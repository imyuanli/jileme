create table public.accounting_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('expense', 'income')),
  amount_cents bigint not null check (amount_cents > 0 and amount_cents < 100000000000),
  category text not null,
  note text not null default '' check (char_length(note) <= 200),
  occurred_at timestamptz not null,
  occurred_on date generated always as (
    (occurred_at at time zone 'Asia/Shanghai')::date
  ) stored,
  created_at timestamptz not null default now(),
  constraint accounting_transactions_category_check check (
    (
      type = 'expense'
      and category in (
        'food', 'shopping', 'daily', 'transport', 'vegetables', 'fruit', 'snacks',
        'sports', 'entertainment', 'communication', 'clothing', 'beauty', 'housing',
        'home', 'children', 'elders', 'social', 'travel', 'tobacco_alcohol', 'digital',
        'car', 'medical', 'books', 'study', 'pets', 'cash_gift', 'gift', 'office',
        'repair', 'donation', 'lottery', 'family_friends', 'delivery'
      )
    )
    or
    (
      type = 'income'
      and category in ('salary', 'part_time', 'investment', 'cash_gift', 'other')
    )
  )
);

create index accounting_transactions_user_date_idx
  on public.accounting_transactions (user_id, occurred_on desc, occurred_at desc);

create table public.accounting_limits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  period text not null check (period in ('day', 'week', 'month')),
  period_start date not null,
  amount_cents bigint not null check (amount_cents > 0 and amount_cents < 100000000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint accounting_limits_period_start_check check (
    period = 'day'
    or (period = 'week' and extract(isodow from period_start) = 1)
    or (period = 'month' and extract(day from period_start) = 1)
  ),
  unique (user_id, period, period_start)
);

alter table public.accounting_transactions enable row level security;
alter table public.accounting_limits enable row level security;

revoke all on public.accounting_transactions from anon, authenticated;
revoke all on public.accounting_limits from anon, authenticated;

grant select, insert on public.accounting_transactions to authenticated;
grant select, insert, update, delete on public.accounting_limits to authenticated;

create policy "Users can view their accounting transactions"
  on public.accounting_transactions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their accounting transactions"
  on public.accounting_transactions
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can view their accounting limits"
  on public.accounting_limits
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their accounting limits"
  on public.accounting_limits
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their accounting limits"
  on public.accounting_limits
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their accounting limits"
  on public.accounting_limits
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
