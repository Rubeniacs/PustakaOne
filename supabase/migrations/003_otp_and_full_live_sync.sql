-- ============================================================================
-- PustakaOne — Server-Side Signup OTP Table & Cancel Pending Loan RPC
-- ============================================================================

-- 1. Server-only OTP verification table (accessed exclusively via service_role in /api/*)
create table if not exists public.signup_otps (
  campus_email text primary key,
  personal_email text not null default '',
  code_hash text not null,
  payload jsonb not null default '{}'::jsonb,
  attempts integer not null default 0,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.signup_otps enable row level security;
-- No anon/authenticated policies: strictly server-only via service_role

-- 2. Atomic Borrower Cancel Pending Loan RPC (Restores book availability + refunds escrow)
create or replace function public.borrower_cancel_pending_loan(p_loan_id bigint)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_uid uuid := auth.uid();
  v_loan public.loans%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required');
  end if;

  select * into v_loan from public.loans where id = p_loan_id for update;
  if not found or v_loan.borrower_id <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'Pinjaman tidak ditemukan.');
  end if;
  if v_loan.status not in ('pending', 'approved') then
    return jsonb_build_object('ok', false, 'error', 'Hanya permintaan yang belum diambil yang dapat dibatalkan.');
  end if;

  update public.loans
  set status = 'cancelled',
      refunded = v_loan.deposit_locked
  where id = p_loan_id;

  if v_loan.book_id is not null then
    update public.books set available = true where id = v_loan.book_id;
  end if;

  update public.wallets
  set active_balance = active_balance + v_loan.deposit_locked,
      locked_balance = greatest(0, locked_balance - v_loan.deposit_locked),
      updated_at = now()
  where user_id = v_loan.borrower_id;

  insert into public.wallet_ledger (user_id, loan_id, title, kind, amount)
  values (
    v_loan.borrower_id,
    v_loan.id,
    'Escrow Batal Cair · ' || v_loan.title,
    'in',
    v_loan.deposit_locked
  );

  return jsonb_build_object('ok', true, 'refunded', v_loan.deposit_locked);
end;
$$;

-- 3. Host Moves Loan into Mediation (Holds escrow & records dispute proof)
create or replace function public.host_start_mediation(
  p_loan_id bigint,
  p_dispute jsonb
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_uid uuid := auth.uid();
  v_loan public.loans%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required');
  end if;

  select * into v_loan from public.loans where id = p_loan_id for update;
  if not found or v_loan.host_id <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'Pinjaman tidak ditemukan atau bukan milikmu.');
  end if;

  update public.loans
  set status = 'mediation',
      dispute = p_dispute
  where id = p_loan_id;

  return jsonb_build_object('ok', true);
end;
$$;
