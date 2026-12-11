-- ============================================================================
-- PustakaOne — Production PostgreSQL Schema for Supabase
-- ACID Escrow Wallet, Multi-Copy Catalog, Loans, Community, Editorial & FCM
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES (Linked to Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  initials text not null,
  angkatan text not null default 'Angkatan 2024',
  jurusan text not null default 'Sistem Informasi',
  address text not null default '',
  campus_email text unique not null,
  personal_email text not null default '',
  verified_campus boolean not null default false,
  host_verified boolean not null default false,
  ktm_photo_url text,
  roles text[] not null default array['user']::text[],
  payout_provider text check (payout_provider in ('DANA', 'GoPay', 'OVO', 'Bank')),
  payout_account text,
  default_meetup text default 'Lobby Fasilkom',
  allow_drop_point boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. WALLETS (Server-Authoritative Escrow Balances)
create table if not exists public.wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  active_balance integer not null default 0 check (active_balance >= 0),
  locked_balance integer not null default 0 check (locked_balance >= 0),
  updated_at timestamptz not null default now()
);

-- 3. WALLET LEDGER (Immutable Append-Only Mutasi)
create table if not exists public.wallet_ledger (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  loan_id bigint,
  idempotency_key text unique,
  title text not null,
  kind text not null check (kind in ('in', 'penalty', 'lock')),
  amount integer not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_wallet_ledger_user_created
  on public.wallet_ledger (user_id, created_at desc);

-- 4. QRIS PAYMENT ORDERS (Midtrans Core API / Xendit QRIS)
create table if not exists public.payment_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  gateway text not null check (gateway in ('midtrans', 'xendit')),
  gateway_order_id text unique not null,
  amount integer not null check (amount >= 10000 and amount <= 2000000),
  qr_string text not null,
  qr_image_url text,
  status text not null default 'pending' check (status in ('pending', 'paid', 'expired', 'failed')),
  expires_at timestamptz not null,
  paid_at timestamptz,
  raw_response jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_payment_orders_user_status
  on public.payment_orders (user_id, status, created_at desc);

-- 5. BOOKS (Multi-Copy Campus Catalog)
create table if not exists public.books (
  id bigserial primary key,
  owner_id uuid references public.profiles(id) on delete set null,
  owner_book_id bigint,
  available boolean not null default true,
  title text not null,
  normalized_title text not null,
  author text not null,
  isbn text,
  category text not null,
  condition text not null default 'Mulus 95%',
  owner_name text not null,
  owner_initials text not null,
  jurusan text not null,
  last_active text not null default 'Baru saja',
  meetup text not null,
  deposit integer not null check (deposit >= 15000 and deposit <= 500000),
  duration integer not null default 7,
  borrow_count integer not null default 0,
  cover_bg text not null default '#1B3B36',
  cover_accent text not null default '#D4A373',
  ownership_photos jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_books_normalized_title on public.books (normalized_title);
create index if not exists idx_books_isbn on public.books (isbn);
create index if not exists idx_books_category on public.books (category);

-- 6. LOANS (Full Lifecycle: Pending -> Active/Late -> Returned/Mediation)
create table if not exists public.loans (
  id bigserial primary key,
  book_id bigint references public.books(id) on delete set null,
  borrower_id uuid not null references public.profiles(id) on delete cascade,
  host_id uuid references public.profiles(id) on delete set null,
  title text not null,
  author text not null,
  owner_name text not null,
  borrower_name text not null,
  borrower_initials text not null,
  jurusan text not null,
  pickup text not null,
  handover_mode text not null default 'meetup' check (handover_mode in ('meetup', 'dropoff')),
  time_slot text,
  check_in_status text not null default 'scheduled' check (check_in_status in ('scheduled', 'otw', 'arrived', 'dropped_off')),
  handover_code text not null,
  handover_photos jsonb,
  return_photos jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved', 'active', 'late', 'return_pending', 'returned', 'rejected', 'cancelled', 'mediation')),
  requested_at text default 'Diajukan baru saja',
  days_left integer not null default 7,
  total_days integer not null default 7,
  due_date_label text,
  due_at timestamptz,
  extended boolean not null default false,
  deposit_locked integer not null check (deposit_locked >= 0),
  late_days integer not null default 0,
  penalty integer not null default 0,
  refunded integer not null default 0,
  dispute jsonb,
  cover_bg text not null default '#1B3B36',
  cover_accent text not null default '#D4A373',
  returned_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_loans_borrower on public.loans (borrower_id, status);
create index if not exists idx_loans_host on public.loans (host_id, status);

-- 7. COMMUNITY POSTS & LIKES
create table if not exists public.community_posts (
  id bigserial primary key,
  type text not null check (type in ('cerita', 'request')),
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null,
  author_initials text not null,
  author_jurusan text not null,
  content text not null,
  book_title text not null,
  book_author text not null,
  linked_book_id bigint references public.books(id) on delete set null,
  likes_count integer not null default 0,
  fulfilled_by text,
  fulfilled_book_id bigint references public.books(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.community_post_likes (
  post_id bigint not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- 8. EDITORIAL REVIEWS (2-Layer Curation & Moderation)
create table if not exists public.editorial_reviews (
  id text primary key,
  section text not null check (section in ('pilihan', 'bedah', 'santai', 'pembaca')),
  kicker text not null,
  title text not null,
  dek text not null,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null,
  author_role text not null,
  read_minutes integer not null default 4,
  published_label text not null default 'Hari ini',
  hero_image text not null default '',
  image_caption text not null default '',
  pull_quote text not null default '',
  paragraphs jsonb not null default '[]'::jsonb,
  takeaways jsonb not null default '[]'::jsonb,
  linked_book_titles text[] not null default '{}'::text[],
  cover_bg text not null default '#1B3B36',
  cover_accent text not null default '#D4A373',
  featured boolean not null default false,
  is_reader_submission boolean not null default false,
  status text not null default 'published' check (status in ('published', 'pending_curation', 'hidden', 'rejected')),
  reported_count integer not null default 0,
  report_reason text,
  curator_note text,
  curated_by text,
  created_at timestamptz not null default now()
);

-- 9. ANDROID FCM DEVICES
create table if not exists public.user_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  fcm_token text unique not null,
  platform text not null default 'android',
  quiet_hours_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- TRIGGERS & ACID RPC FUNCTIONS
-- ============================================================================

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
  values (new.id, 0, 0)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Atomic QRIS Webhook Settlement RPC (Called by Edge Function / Server with service_role)
create or replace function public.settle_qris_order(p_gateway_order_id text)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_order public.payment_orders%rowtype;
begin
  select * into v_order
  from public.payment_orders
  where gateway_order_id = p_gateway_order_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'order_not_found');
  end if;

  if v_order.status = 'paid' then
    return jsonb_build_object('ok', true, 'idempotent', true, 'amount', v_order.amount);
  end if;

  update public.payment_orders
  set status = 'paid', paid_at = now()
  where id = v_order.id;

  update public.wallets
  set active_balance = active_balance + v_order.amount,
      updated_at = now()
  where user_id = v_order.user_id;

  insert into public.wallet_ledger (user_id, idempotency_key, title, kind, amount)
  values (
    v_order.user_id,
    'qris:' || v_order.gateway_order_id,
    'Top-up Deposit QRIS',
    'in',
    v_order.amount
  )
  on conflict (idempotency_key) do nothing;

  return jsonb_build_object('ok', true, 'amount', v_order.amount, 'user_id', v_order.user_id);
end;
$$;

-- Atomic Borrow Lock RPC
create or replace function public.lock_escrow_for_borrow(
  p_user_id uuid,
  p_amount integer,
  p_book_title text,
  p_idempotency_key text
)
returns boolean
language plpgsql
security definer
as $$
declare
  v_wallet public.wallets%rowtype;
begin
  select * into v_wallet
  from public.wallets
  where user_id = p_user_id
  for update;

  if not found or v_wallet.active_balance < p_amount then
    return false;
  end if;

  update public.wallets
  set active_balance = active_balance - p_amount,
      locked_balance = locked_balance + p_amount,
      updated_at = now()
  where user_id = p_user_id;

  insert into public.wallet_ledger (user_id, idempotency_key, title, kind, amount)
  values (p_user_id, p_idempotency_key, 'Escrow Terkunci · ' || p_book_title, 'lock', -p_amount)
  on conflict (idempotency_key) do nothing;

  return true;
end;
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.wallets enable row level security;
alter table public.wallet_ledger enable row level security;
alter table public.payment_orders enable row level security;
alter table public.books enable row level security;
alter table public.loans enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_post_likes enable row level security;
alter table public.editorial_reviews enable row level security;
alter table public.user_devices enable row level security;

create policy "Profiles readable by authenticated" on public.profiles
  for select to authenticated using (true);
create policy "Users update own profile" on public.profiles
  for update to authenticated using (auth.uid() = id);

create policy "Users read own wallet" on public.wallets
  for select to authenticated using (auth.uid() = user_id);
create policy "Users read own ledger" on public.wallet_ledger
  for select to authenticated using (auth.uid() = user_id);
create policy "Users read own payment orders" on public.payment_orders
  for select to authenticated using (auth.uid() = user_id);

create policy "Books readable by all authenticated" on public.books
  for select to authenticated using (true);
create policy "Authenticated users insert own books" on public.books
  for insert to authenticated with check (auth.uid() = owner_id);
create policy "Owners update own books" on public.books
  for update to authenticated using (auth.uid() = owner_id);

create policy "Participants read own loans" on public.loans
  for select to authenticated using (auth.uid() = borrower_id or auth.uid() = host_id);
create policy "Borrowers insert loans" on public.loans
  for insert to authenticated with check (auth.uid() = borrower_id);
create policy "Participants update loans" on public.loans
  for update to authenticated using (auth.uid() = borrower_id or auth.uid() = host_id);

create policy "Community posts readable" on public.community_posts
  for select to authenticated using (true);
create policy "Community posts insertable" on public.community_posts
  for insert to authenticated with check (auth.uid() = author_id);
create policy "Community posts updatable" on public.community_posts
  for update to authenticated using (true);

create policy "Community likes manageable" on public.community_post_likes
  for all to authenticated using (auth.uid() = user_id);

create policy "Reviews readable" on public.editorial_reviews
  for select to authenticated using (true);
create policy "Reviews insertable" on public.editorial_reviews
  for insert to authenticated with check (auth.uid() = author_id);
create policy "Reviews updatable" on public.editorial_reviews
  for update to authenticated using (true);

create policy "Users manage own FCM devices" on public.user_devices
  for all to authenticated using (auth.uid() = user_id);

-- Private Storage Bucket for KTM & Book Handover Photos
insert into storage.buckets (id, name, public)
values ('pustaka-private', 'pustaka-private', false)
on conflict (id) do nothing;

create policy "Authenticated users upload own proof photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'pustaka-private' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Authenticated users read proof photos"
  on storage.objects for select to authenticated
  using (bucket_id = 'pustaka-private');
