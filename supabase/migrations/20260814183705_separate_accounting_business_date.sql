drop index if exists public.accounting_transactions_user_date_idx;

alter table public.accounting_transactions
  rename column occurred_at to legacy_occurred_at;

alter table public.accounting_transactions
  rename column occurred_on to legacy_occurred_on;

alter table public.accounting_transactions
  add column occurred_on date;

update public.accounting_transactions
set occurred_on = legacy_occurred_on;

alter table public.accounting_transactions
  alter column occurred_on set not null,
  alter column legacy_occurred_at drop not null;

comment on column public.accounting_transactions.legacy_occurred_at is
  'Legacy user-selected timestamp retained during the business-date migration.';

comment on column public.accounting_transactions.legacy_occurred_on is
  'Legacy generated date retained during the business-date migration.';

create index accounting_transactions_user_date_idx
  on public.accounting_transactions (user_id, occurred_on desc, created_at desc);
