-- ============================================================================
-- PustakaOne — Live Multi-User RPCs, Realtime Publication & Starter Balance
-- ============================================================================

-- Allow authenticated users to upsert their own profile cleanly
drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles
  for insert to authenticated with check (auth.uid() = id);

-- Allow authenticated users to read books and update availability via RPCs
drop policy if exists "Books readable by public" on public.books;
create policy "Books readable by public" on public.books
  for select to anon, authenticated using (true);

-- Give newly registered students starter balance so live borrowing works immediately
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
declare
  v_name text;
  v_initials text;
begin
  v_name := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));
  v_initials := upper(left(v_name, 2));

  insert into public.profiles (
    id, full_name, initials, angkatan, jurusan, address,
    campus_email, personal_email, verified_campus, host_verified
  ) values (
    new.id,
    v_name,
    coalesce(new.raw_user_meta_data->>'initials', v_initials),
    coalesce(new.raw_user_meta_data->>'angkatan', 'Angkatan 2024'),
    coalesce(new.raw_user_meta_data->>'jurusan', 'Sistem Informasi'),
    coalesce(new.raw_user_meta_data->>'address', ''),
    coalesce(new.raw_user_meta_data->>'campus_email', new.email),
    coalesce(new.raw_user_meta_data->>'personal_email', ''),
    true,
    false
  )
  on conflict (id) do nothing;

  insert into public.wallets (user_id, active_balance, locked_balance)
  values (new.id, 120000, 0)
  on conflict (user_id) do nothing;

  insert into public.wallet_ledger (user_id, idempotency_key, title, kind, amount)
  values (new.id, 'welcome:' || new.id::text, 'Saldo Awal Komunitas PustakaOne', 'in', 120000)
  on conflict (idempotency_key) do nothing;

  return new;
end;
$$;

-- 1. Atomic Wallet Top-Up RPC (QRIS Top-Up)
create or replace function public.topup_wallet_balance(
  p_amount integer,
  p_title text default 'Top-up Deposit QRIS'
)
returns integer
language plpgsql
security definer
as $$
declare
  v_uid uuid := auth.uid();
  v_new_balance integer;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if p_amount is null or p_amount < 1000 or p_amount > 5000000 then
    raise exception 'Invalid top-up amount';
  end if;

  insert into public.wallets (user_id, active_balance, locked_balance)
  values (v_uid, p_amount, 0)
  on conflict (user_id) do update
    set active_balance = public.wallets.active_balance + p_amount,
        updated_at = now()
  returning active_balance into v_new_balance;

  insert into public.wallet_ledger (user_id, title, kind, amount)
  values (v_uid, coalesce(nullif(trim(p_title), ''), 'Top-up Deposit QRIS'), 'in', p_amount);

  return v_new_balance;
end;
$$;

-- 2. Atomic Two-Way Borrow Submission RPC (Prevents self-borrow, locks escrow, notifies host)
create or replace function public.submit_borrow_request(
  p_book_id bigint,
  p_pickup text,
  p_handover_mode text,
  p_time_slot text,
  p_handover_code text,
  p_due_date_label text
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_uid uuid := auth.uid();
  v_book public.books%rowtype;
  v_borrower public.profiles%rowtype;
  v_wallet public.wallets%rowtype;
  v_loan_id bigint;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Silakan masuk terlebih dahulu.');
  end if;

  select * into v_book from public.books where id = p_book_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Buku tidak ditemukan di katalog.');
  end if;
  if not v_book.available then
    return jsonb_build_object('ok', false, 'error', 'Buku ini sedang dipinjam pengguna lain.');
  end if;
  if v_book.owner_id is not null and v_book.owner_id = v_uid then
    return jsonb_build_object('ok', false, 'error', 'Kamu tidak dapat meminjam buku koleksi pribadimu sendiri.');
  end if;

  select * into v_borrower from public.profiles where id = v_uid;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Profil mahasiswa belum ditemukan.');
  end if;

  select * into v_wallet from public.wallets where user_id = v_uid for update;
  if not found or v_wallet.active_balance < v_book.deposit then
    return jsonb_build_object('ok', false, 'error', 'Saldo escrow aktif belum mencukupi deposit buku.');
  end if;

  update public.wallets
  set active_balance = active_balance - v_book.deposit,
      locked_balance = locked_balance + v_book.deposit,
      updated_at = now()
  where user_id = v_uid;

  update public.books
  set available = false
  where id = v_book.id;

  insert into public.loans (
    book_id, borrower_id, host_id, title, author, owner_name,
    borrower_name, borrower_initials, jurusan, pickup, handover_mode,
    time_slot, check_in_status, handover_code, status, requested_at,
    days_left, total_days, due_date_label, extended, deposit_locked,
    late_days, penalty, refunded, cover_bg, cover_accent
  ) values (
    v_book.id,
    v_uid,
    v_book.owner_id,
    v_book.title,
    v_book.author,
    v_book.owner_name,
    v_borrower.full_name,
    v_borrower.initials,
    v_borrower.jurusan,
    coalesce(nullif(trim(p_pickup), ''), v_book.meetup),
    case when p_handover_mode = 'dropoff' then 'dropoff' else 'meetup' end,
    p_time_slot,
    case when p_handover_mode = 'dropoff' then 'dropped_off' else 'scheduled' end,
    p_handover_code,
    case when v_book.owner_id is null then 'approved' else 'pending' end,
    'Baru saja diajukan',
    v_book.duration,
    v_book.duration,
    coalesce(p_due_date_label, 'Menunggu persetujuan'),
    false,
    v_book.deposit,
    0,
    0,
    0,
    v_book.cover_bg,
    v_book.cover_accent
  )
  returning id into v_loan_id;

  insert into public.wallet_ledger (user_id, loan_id, title, kind, amount)
  values (v_uid, v_loan_id, 'Escrow Terkunci · ' || v_book.title, 'lock', -v_book.deposit);

  return jsonb_build_object(
    'ok', true,
    'loan_id', v_loan_id,
    'new_balance', v_wallet.active_balance - v_book.deposit
  );
end;
$$;

-- 3. Host Approves Borrow Request
create or replace function public.host_approve_borrow_request(
  p_loan_id bigint,
  p_handover_photos jsonb default null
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
    return jsonb_build_object('ok', false, 'error', 'Permintaan tidak ditemukan atau bukan milikmu.');
  end if;

  update public.loans
  set status = 'approved',
      handover_photos = coalesce(p_handover_photos, handover_photos)
  where id = p_loan_id;

  return jsonb_build_object('ok', true);
end;
$$;

-- 4. Host Rejects Borrow Request (Atomically unlocks & refunds borrower escrow)
create or replace function public.host_reject_borrow_request(p_loan_id bigint)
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
    return jsonb_build_object('ok', false, 'error', 'Permintaan tidak ditemukan atau bukan milikmu.');
  end if;
  if v_loan.status <> 'pending' then
    return jsonb_build_object('ok', false, 'error', 'Permintaan ini sudah diproses.');
  end if;

  update public.loans
  set status = 'rejected',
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
    'Refund Escrow (Ditolak) · ' || v_loan.title,
    'in',
    v_loan.deposit_locked
  );

  return jsonb_build_object('ok', true);
end;
$$;

-- 5. Borrower Confirms Physical Pickup (Moves loan from approved -> active)
create or replace function public.borrower_confirm_pickup(
  p_loan_id bigint,
  p_handover_photos jsonb default null,
  p_pickup text default null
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
  if not found or v_loan.borrower_id <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'Pinjaman tidak ditemukan.');
  end if;

  update public.loans
  set status = 'active',
      pickup = coalesce(nullif(trim(p_pickup), ''), pickup),
      handover_photos = coalesce(p_handover_photos, handover_photos),
      due_at = now() + make_interval(days => greatest(1, v_loan.total_days))
  where id = p_loan_id;

  return jsonb_build_object('ok', true);
end;
$$;

-- 6. Borrower Submits Return With 2 Condition Photos (Moves loan -> return_pending)
create or replace function public.borrower_submit_return(
  p_loan_id bigint,
  p_return_photos jsonb default null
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
  if not found or v_loan.borrower_id <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'Pinjaman tidak ditemukan.');
  end if;

  if v_loan.host_id is null then
    -- Community starter book (no individual host account): settle immediately upon 2-photo return
    update public.loans
    set status = 'returned',
        return_photos = coalesce(p_return_photos, return_photos),
        refunded = v_loan.deposit_locked,
        returned_at = now()
    where id = p_loan_id;

    if v_loan.book_id is not null then
      update public.books
      set available = true,
          borrow_count = borrow_count + 1
      where id = v_loan.book_id;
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
      'Deposit Cair · ' || v_loan.title,
      'in',
      v_loan.deposit_locked
    );

    return jsonb_build_object('ok', true, 'auto_settled', true, 'refunded', v_loan.deposit_locked);
  end if;

  update public.loans
  set status = 'return_pending',
      return_photos = coalesce(p_return_photos, return_photos)
  where id = p_loan_id;

  return jsonb_build_object('ok', true, 'auto_settled', false);
end;
$$;

-- 7. Host Completes Return Inspection & Releases Escrow Atomically
create or replace function public.host_complete_return(
  p_loan_id bigint,
  p_penalty integer default 0,
  p_damage_claim integer default 0,
  p_dispute jsonb default null
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_uid uuid := auth.uid();
  v_loan public.loans%rowtype;
  v_safe_penalty integer;
  v_safe_damage integer;
  v_total_deduction integer;
  v_borrower_refund integer;
  v_host_payout integer;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required');
  end if;

  select * into v_loan from public.loans where id = p_loan_id for update;
  if not found or v_loan.host_id <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'Pinjaman tidak ditemukan atau bukan milikmu.');
  end if;
  if v_loan.status = 'returned' then
    return jsonb_build_object('ok', true, 'idempotent', true);
  end if;

  v_safe_penalty := greatest(0, coalesce(p_penalty, 0));
  v_safe_damage := greatest(0, coalesce(p_damage_claim, 0));
  v_total_deduction := least(v_loan.deposit_locked, v_safe_penalty + v_safe_damage);
  v_borrower_refund := greatest(0, v_loan.deposit_locked - v_total_deduction);
  v_host_payout := least(v_total_deduction, round(v_safe_penalty * 0.8)::integer + v_safe_damage);

  update public.loans
  set status = 'returned',
      penalty = v_total_deduction,
      refunded = v_borrower_refund,
      dispute = coalesce(p_dispute, dispute),
      returned_at = now()
  where id = p_loan_id;

  if v_loan.book_id is not null then
    update public.books
    set available = true,
        borrow_count = borrow_count + 1
    where id = v_loan.book_id;
  end if;

  update public.wallets
  set active_balance = active_balance + v_borrower_refund,
      locked_balance = greatest(0, locked_balance - v_loan.deposit_locked),
      updated_at = now()
  where user_id = v_loan.borrower_id;

  insert into public.wallet_ledger (user_id, loan_id, title, kind, amount)
  values (
    v_loan.borrower_id,
    v_loan.id,
    'Deposit Cair · ' || v_loan.title,
    'in',
    v_borrower_refund
  );

  if v_host_payout > 0 and v_loan.host_id is not null then
    update public.wallets
    set active_balance = active_balance + v_host_payout,
        updated_at = now()
    where user_id = v_loan.host_id;

    insert into public.wallet_ledger (user_id, loan_id, title, kind, amount)
    values (
      v_loan.host_id,
      v_loan.id,
      'Kompensasi Pustakawan · ' || v_loan.title,
      'in',
      v_host_payout
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'refunded', v_borrower_refund,
    'host_payout', v_host_payout
  );
end;
$$;

-- 8. Enable Supabase Realtime on Core Live Tables
do $$
declare
  tbl text;
begin
  foreach tbl in array array['books', 'loans', 'community_posts', 'editorial_reviews', 'wallets', 'wallet_ledger']
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end;
$$;
