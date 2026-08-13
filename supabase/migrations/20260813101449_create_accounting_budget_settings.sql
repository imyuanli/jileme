create table public.accounting_budget_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  period text not null check (period in ('day', 'week', 'month')),
  amount_cents bigint not null check (amount_cents > 0 and amount_cents < 100000000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.accounting_budget_settings (
  user_id,
  period,
  amount_cents,
  created_at,
  updated_at
)
select distinct on (user_id)
  user_id,
  period,
  amount_cents,
  created_at,
  updated_at
from public.accounting_limits
order by
  user_id,
  updated_at desc,
  case period
    when 'month' then 1
    when 'week' then 2
    when 'day' then 3
  end,
  period_start desc;

alter table public.accounting_budget_settings enable row level security;

revoke all on public.accounting_budget_settings from anon, authenticated;
grant select, insert, update, delete on public.accounting_budget_settings to authenticated;

create policy "Users can view their accounting budget"
  on public.accounting_budget_settings
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their accounting budget"
  on public.accounting_budget_settings
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their accounting budget"
  on public.accounting_budget_settings
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their accounting budget"
  on public.accounting_budget_settings
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
