-- Collaboration has two roles only: ledger owner and editors who manage their own entries.
update public.accounting_ledger_members
set role = 'editor'
where role = 'viewer';

alter table public.accounting_ledger_members
  drop constraint if exists accounting_ledger_members_role_check;

alter table public.accounting_ledger_members
  add constraint accounting_ledger_members_role_check check (role = 'editor');

drop policy if exists "Owners can update members"
  on public.accounting_ledger_members;

revoke update on public.accounting_ledger_members from authenticated;

drop trigger if exists accounting_ledger_member_cleanup_quick_default
  on public.accounting_ledger_members;

create or replace function private.cleanup_accounting_ledger_quick_default()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.accounting_ledger_quick_defaults
  where user_id = old.user_id and ledger_id = old.ledger_id;

  return old;
end;
$$;

create trigger accounting_ledger_member_cleanup_quick_default
after delete on public.accounting_ledger_members
for each row execute function private.cleanup_accounting_ledger_quick_default();

-- One reusable invite link is stored per ledger. Resetting replaces the token in-place.
create table public.accounting_ledger_invite_links (
  ledger_id uuid primary key references public.accounting_ledgers(id) on delete cascade,
  token text not null unique check (token ~ '^[0-9a-f]{64}$'),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.accounting_ledger_invite_links enable row level security;

revoke all on public.accounting_ledger_invite_links from anon, authenticated;
grant select, update on public.accounting_ledger_invite_links to authenticated;

create policy "Owners can view ledger invite links"
  on public.accounting_ledger_invite_links
  for select
  to authenticated
  using ((select private.owns_accounting_ledger(ledger_id)));

create policy "Owners can reset ledger invite links"
  on public.accounting_ledger_invite_links
  for update
  to authenticated
  using ((select private.owns_accounting_ledger(ledger_id)))
  with check (
    (select private.owns_accounting_ledger(ledger_id))
    and created_by = (select auth.uid())
  );

create trigger accounting_ledger_invite_link_set_updated_at
before update on public.accounting_ledger_invite_links
for each row execute function private.set_accounting_ledger_updated_at();

create or replace function private.create_accounting_ledger_invite_link()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.accounting_ledger_invite_links (ledger_id, token, created_by)
  values (
    new.id,
    pg_catalog.encode(extensions.gen_random_bytes(32), 'hex'),
    new.owner_user_id
  )
  on conflict (ledger_id) do nothing;

  return new;
end;
$$;

revoke execute on function private.create_accounting_ledger_invite_link()
  from public, anon, authenticated, service_role;

create trigger accounting_ledger_create_invite_link
after insert on public.accounting_ledgers
for each row execute function private.create_accounting_ledger_invite_link();

insert into public.accounting_ledger_invite_links (ledger_id, token, created_by)
select
  ledger.id,
  pg_catalog.encode(extensions.gen_random_bytes(32), 'hex'),
  ledger.owner_user_id
from public.accounting_ledgers ledger
on conflict (ledger_id) do nothing;

drop function if exists public.accept_accounting_ledger_invite(text, text);
drop table public.accounting_ledger_invites;

create or replace function public.accept_accounting_ledger_invite(
  p_token text,
  p_display_name text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  matched_ledger_id uuid;
begin
  if current_user_id is null then
    raise exception 'UNAUTHORIZED' using errcode = '42501';
  end if;

  if char_length(btrim(p_display_name)) not between 1 and 100 then
    raise exception 'INVALID_DISPLAY_NAME' using errcode = '22023';
  end if;

  select invite_link.ledger_id
  into matched_ledger_id
  from public.accounting_ledger_invite_links invite_link
  where invite_link.token = p_token;

  if matched_ledger_id is null then
    raise exception 'INVITE_INVALID' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.accounting_ledgers ledger
    where ledger.id = matched_ledger_id
      and ledger.owner_user_id = current_user_id
  ) then
    insert into public.accounting_ledger_members (
      ledger_id,
      user_id,
      role,
      display_name
    ) values (
      matched_ledger_id,
      current_user_id,
      'editor',
      btrim(p_display_name)
    )
    on conflict (ledger_id, user_id) do update
    set display_name = excluded.display_name;
  end if;

  return matched_ledger_id;
end;
$$;

revoke execute on function public.accept_accounting_ledger_invite(text, text)
  from public, anon;
grant execute on function public.accept_accounting_ledger_invite(text, text)
  to authenticated;

-- A transaction owner is the only user who can change or delete the original entry.
grant update, delete on public.accounting_transactions to authenticated;

create policy "Users can update their accounting transactions"
  on public.accounting_transactions
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their accounting transactions"
  on public.accounting_transactions
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Transaction or ledger owners can remove relations"
  on public.accounting_transaction_ledgers;

create policy "Transaction owners can remove relations"
  on public.accounting_transaction_ledgers
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.accounting_transactions txn
      where txn.id = transaction_id
        and txn.user_id = (select auth.uid())
    )
  );

create or replace function public.set_accounting_transaction_ledgers(
  p_transaction_id uuid,
  p_ledger_ids uuid[] default '{}'::uuid[]
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  selected_ledger_ids uuid[];
begin
  if not exists (
    select 1
    from public.accounting_transactions txn
    where txn.id = p_transaction_id
      and txn.user_id = current_user_id
  ) then
    raise exception 'TRANSACTION_FORBIDDEN' using errcode = '42501';
  end if;

  select coalesce(array_agg(distinct ledger_id), '{}'::uuid[])
  into selected_ledger_ids
  from unnest(coalesce(p_ledger_ids, '{}'::uuid[])) as ledger_id
  where ledger_id is not null;

  if cardinality(selected_ledger_ids) > 20 then
    raise exception 'TOO_MANY_LEDGERS' using errcode = '22023';
  end if;

  if exists (
    select 1
    from unnest(selected_ledger_ids) as ledger_id
    where not private.can_write_accounting_ledger(ledger_id)
  ) then
    raise exception 'LEDGER_FORBIDDEN' using errcode = '42501';
  end if;

  delete from public.accounting_transaction_ledgers relation
  where relation.transaction_id = p_transaction_id
    and private.can_write_accounting_ledger(relation.ledger_id);

  insert into public.accounting_transaction_ledgers (transaction_id, ledger_id, added_by)
  select p_transaction_id, ledger_id, current_user_id
  from unnest(selected_ledger_ids) as ledger_id;
end;
$$;

create or replace function public.update_accounting_transaction_with_ledgers(
  p_transaction_id uuid,
  p_type text,
  p_amount_cents bigint,
  p_category text,
  p_note text,
  p_occurred_on date,
  p_ledger_ids uuid[] default '{}'::uuid[]
)
returns setof public.accounting_transactions
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
begin
  if not exists (
    select 1
    from public.accounting_transactions txn
    where txn.id = p_transaction_id
      and txn.user_id = current_user_id
  ) then
    raise exception 'TRANSACTION_FORBIDDEN' using errcode = '42501';
  end if;

  perform public.set_accounting_transaction_ledgers(p_transaction_id, p_ledger_ids);

  update public.accounting_transactions
  set
    type = p_type,
    amount_cents = p_amount_cents,
    category = p_category,
    note = p_note,
    occurred_on = p_occurred_on
  where id = p_transaction_id
    and user_id = current_user_id;

  return query
  select txn.*
  from public.accounting_transactions txn
  where txn.id = p_transaction_id
    and txn.user_id = current_user_id;
end;
$$;

revoke execute on function public.update_accounting_transaction_with_ledgers(
  uuid,
  text,
  bigint,
  text,
  text,
  date,
  uuid[]
) from public, anon;

grant execute on function public.update_accounting_transaction_with_ledgers(
  uuid,
  text,
  bigint,
  text,
  text,
  date,
  uuid[]
) to authenticated;
