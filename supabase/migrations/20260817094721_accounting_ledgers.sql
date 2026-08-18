create schema if not exists private;

revoke all on schema private from public, anon, authenticated;

create table public.accounting_ledgers (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  owner_label text not null check (
    char_length(btrim(owner_label)) between 1 and 100
  ),
  name text not null check (
    char_length(btrim(name)) between 1 and 40
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index accounting_ledgers_owner_idx
  on public.accounting_ledgers (owner_user_id, updated_at desc);

create table public.accounting_ledger_members (
  ledger_id uuid not null references public.accounting_ledgers(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('editor', 'viewer')),
  display_name text not null check (
    char_length(btrim(display_name)) between 1 and 100
  ),
  joined_at timestamptz not null default now(),
  primary key (ledger_id, user_id)
);

create index accounting_ledger_members_user_idx
  on public.accounting_ledger_members (user_id, ledger_id);

create table public.accounting_transaction_ledgers (
  transaction_id uuid not null
    references public.accounting_transactions(id) on delete cascade,
  ledger_id uuid not null
    references public.accounting_ledgers(id) on delete cascade,
  added_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (transaction_id, ledger_id)
);

create index accounting_transaction_ledgers_ledger_idx
  on public.accounting_transaction_ledgers (ledger_id, transaction_id);

create table public.accounting_ledger_quick_defaults (
  user_id uuid not null references auth.users(id) on delete cascade,
  ledger_id uuid not null references public.accounting_ledgers(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, ledger_id)
);

create index accounting_ledger_quick_defaults_ledger_idx
  on public.accounting_ledger_quick_defaults (ledger_id, user_id);

create table public.accounting_ledger_budget_settings (
  ledger_id uuid primary key references public.accounting_ledgers(id) on delete cascade,
  period text not null check (period in ('day', 'week', 'month')),
  amount_cents bigint not null check (
    amount_cents > 0 and amount_cents < 100000000000
  ),
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.accounting_ledger_invites (
  id uuid primary key default gen_random_uuid(),
  ledger_id uuid not null references public.accounting_ledgers(id) on delete cascade,
  token_hash bytea not null unique,
  role text not null check (role in ('editor', 'viewer')),
  created_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint accounting_ledger_invites_expiry_check check (expires_at > created_at),
  constraint accounting_ledger_invites_acceptance_check check (
    (accepted_at is null and accepted_by is null)
    or (accepted_at is not null and accepted_by is not null)
  )
);

create index accounting_ledger_invites_ledger_idx
  on public.accounting_ledger_invites (ledger_id, created_at desc);

create index accounting_ledger_invites_active_idx
  on public.accounting_ledger_invites (expires_at)
  where accepted_at is null and revoked_at is null;

create or replace function private.accounting_ledger_role(target_ledger_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (
      select 1
      from public.accounting_ledgers
      where id = target_ledger_id
        and owner_user_id = (select auth.uid())
    ) then 'owner'
    else (
      select role
      from public.accounting_ledger_members
      where ledger_id = target_ledger_id
        and user_id = (select auth.uid())
    )
  end;
$$;

create or replace function private.can_view_accounting_ledger(target_ledger_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.accounting_ledger_role(target_ledger_id) is not null;
$$;

create or replace function private.can_write_accounting_ledger(target_ledger_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.accounting_ledger_role(target_ledger_id) in ('owner', 'editor');
$$;

create or replace function private.owns_accounting_ledger(target_ledger_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.accounting_ledger_role(target_ledger_id) = 'owner';
$$;

create or replace function private.can_view_shared_accounting_transaction(
  target_transaction_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.accounting_transaction_ledgers relation
    join public.accounting_ledgers ledger on ledger.id = relation.ledger_id
    left join public.accounting_ledger_members member
      on member.ledger_id = relation.ledger_id
      and member.user_id = (select auth.uid())
    where relation.transaction_id = target_transaction_id
      and (
        ledger.owner_user_id = (select auth.uid())
        or member.user_id is not null
      )
  );
$$;

revoke execute on function private.accounting_ledger_role(uuid)
  from public, anon, authenticated, service_role;
revoke execute on function private.can_view_accounting_ledger(uuid)
  from public, anon, authenticated, service_role;
revoke execute on function private.can_write_accounting_ledger(uuid)
  from public, anon, authenticated, service_role;
revoke execute on function private.owns_accounting_ledger(uuid)
  from public, anon, authenticated, service_role;
revoke execute on function private.can_view_shared_accounting_transaction(uuid)
  from public, anon, authenticated, service_role;

-- RLS policies and invoker RPCs call these helpers as the authenticated role.
-- The private schema is not exposed through PostgREST, so granting usage does
-- not make the functions remotely discoverable as API endpoints.
grant usage on schema private to authenticated;
grant execute on function private.accounting_ledger_role(uuid) to authenticated;
grant execute on function private.can_view_accounting_ledger(uuid) to authenticated;
grant execute on function private.can_write_accounting_ledger(uuid) to authenticated;
grant execute on function private.owns_accounting_ledger(uuid) to authenticated;
grant execute on function private.can_view_shared_accounting_transaction(uuid) to authenticated;

create or replace function private.set_accounting_ledger_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger accounting_ledgers_set_updated_at
before update on public.accounting_ledgers
for each row execute function private.set_accounting_ledger_updated_at();

create trigger accounting_ledger_budget_set_updated_at
before update on public.accounting_ledger_budget_settings
for each row execute function private.set_accounting_ledger_updated_at();

create or replace function private.cleanup_accounting_ledger_quick_default()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    delete from public.accounting_ledger_quick_defaults
    where user_id = old.user_id and ledger_id = old.ledger_id;
  elsif new.role = 'viewer' then
    delete from public.accounting_ledger_quick_defaults
    where user_id = new.user_id and ledger_id = new.ledger_id;
  end if;

  return coalesce(new, old);
end;
$$;

create trigger accounting_ledger_member_cleanup_quick_default
after update of role or delete on public.accounting_ledger_members
for each row execute function private.cleanup_accounting_ledger_quick_default();

alter table public.accounting_ledgers enable row level security;
alter table public.accounting_ledger_members enable row level security;
alter table public.accounting_transaction_ledgers enable row level security;
alter table public.accounting_ledger_quick_defaults enable row level security;
alter table public.accounting_ledger_budget_settings enable row level security;
alter table public.accounting_ledger_invites enable row level security;

revoke all on public.accounting_ledgers from anon, authenticated;
revoke all on public.accounting_ledger_members from anon, authenticated;
revoke all on public.accounting_transaction_ledgers from anon, authenticated;
revoke all on public.accounting_ledger_quick_defaults from anon, authenticated;
revoke all on public.accounting_ledger_budget_settings from anon, authenticated;
revoke all on public.accounting_ledger_invites from anon, authenticated;

grant select, insert, update, delete on public.accounting_ledgers to authenticated;
grant select, update, delete on public.accounting_ledger_members to authenticated;
grant select, insert, delete on public.accounting_transaction_ledgers to authenticated;
grant select, insert, delete on public.accounting_ledger_quick_defaults to authenticated;
grant select, insert, update, delete on public.accounting_ledger_budget_settings to authenticated;
grant select, insert, update, delete on public.accounting_ledger_invites to authenticated;

create policy "Ledger members can view ledgers"
  on public.accounting_ledgers
  for select
  to authenticated
  using ((select private.can_view_accounting_ledger(id)));

create policy "Users can create their ledgers"
  on public.accounting_ledgers
  for insert
  to authenticated
  with check ((select auth.uid()) = owner_user_id);

create policy "Owners can update ledgers"
  on public.accounting_ledgers
  for update
  to authenticated
  using ((select private.owns_accounting_ledger(id)))
  with check ((select auth.uid()) = owner_user_id);

create policy "Owners can delete ledgers"
  on public.accounting_ledgers
  for delete
  to authenticated
  using ((select private.owns_accounting_ledger(id)));

create policy "Ledger members can view members"
  on public.accounting_ledger_members
  for select
  to authenticated
  using ((select private.can_view_accounting_ledger(ledger_id)));

create policy "Owners can update members"
  on public.accounting_ledger_members
  for update
  to authenticated
  using ((select private.owns_accounting_ledger(ledger_id)))
  with check ((select private.owns_accounting_ledger(ledger_id)));

create policy "Owners and members can remove memberships"
  on public.accounting_ledger_members
  for delete
  to authenticated
  using (
    (select private.owns_accounting_ledger(ledger_id))
    or (select auth.uid()) = user_id
  );

create policy "Ledger members can view transaction relations"
  on public.accounting_transaction_ledgers
  for select
  to authenticated
  using ((select private.can_view_accounting_ledger(ledger_id)));

create policy "Transaction owners can add writable ledger relations"
  on public.accounting_transaction_ledgers
  for insert
  to authenticated
  with check (
    (select private.can_write_accounting_ledger(ledger_id))
    and exists (
      select 1
      from public.accounting_transactions txn
      where txn.id = transaction_id
        and txn.user_id = (select auth.uid())
    )
  );

create policy "Transaction or ledger owners can remove relations"
  on public.accounting_transaction_ledgers
  for delete
  to authenticated
  using (
    (select private.owns_accounting_ledger(ledger_id))
    or exists (
      select 1
      from public.accounting_transactions txn
      where txn.id = transaction_id
        and txn.user_id = (select auth.uid())
    )
  );

create policy "Users can view their quick defaults"
  on public.accounting_ledger_quick_defaults
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add writable quick defaults"
  on public.accounting_ledger_quick_defaults
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (select private.can_write_accounting_ledger(ledger_id))
  );

create policy "Users can remove their quick defaults"
  on public.accounting_ledger_quick_defaults
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Ledger members can view ledger budgets"
  on public.accounting_ledger_budget_settings
  for select
  to authenticated
  using ((select private.can_view_accounting_ledger(ledger_id)));

create policy "Owners can create ledger budgets"
  on public.accounting_ledger_budget_settings
  for insert
  to authenticated
  with check ((select private.owns_accounting_ledger(ledger_id)));

create policy "Owners can update ledger budgets"
  on public.accounting_ledger_budget_settings
  for update
  to authenticated
  using ((select private.owns_accounting_ledger(ledger_id)))
  with check ((select private.owns_accounting_ledger(ledger_id)));

create policy "Owners can delete ledger budgets"
  on public.accounting_ledger_budget_settings
  for delete
  to authenticated
  using ((select private.owns_accounting_ledger(ledger_id)));

create policy "Owners can view ledger invites"
  on public.accounting_ledger_invites
  for select
  to authenticated
  using ((select private.owns_accounting_ledger(ledger_id)));

create policy "Owners can create ledger invites"
  on public.accounting_ledger_invites
  for insert
  to authenticated
  with check (
    (select private.owns_accounting_ledger(ledger_id))
    and created_by = (select auth.uid())
  );

create policy "Owners can update ledger invites"
  on public.accounting_ledger_invites
  for update
  to authenticated
  using ((select private.owns_accounting_ledger(ledger_id)))
  with check ((select private.owns_accounting_ledger(ledger_id)));

create policy "Owners can delete ledger invites"
  on public.accounting_ledger_invites
  for delete
  to authenticated
  using ((select private.owns_accounting_ledger(ledger_id)));

drop policy if exists "Users can view their accounting transactions"
  on public.accounting_transactions;

create policy "Users can view accessible accounting transactions"
  on public.accounting_transactions
  for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.can_view_shared_accounting_transaction(id))
  );

create or replace function public.create_accounting_transaction_with_ledgers(
  p_type text,
  p_amount_cents bigint,
  p_category text,
  p_note text,
  p_occurred_on date,
  p_use_quick_defaults boolean,
  p_ledger_ids uuid[] default '{}'::uuid[]
)
returns setof public.accounting_transactions
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  selected_ledger_ids uuid[];
  new_transaction_id uuid;
begin
  if current_user_id is null then
    raise exception 'UNAUTHORIZED' using errcode = '42501';
  end if;

  if p_use_quick_defaults then
    select coalesce(array_agg(defaults.ledger_id order by defaults.created_at), '{}'::uuid[])
    into selected_ledger_ids
    from public.accounting_ledger_quick_defaults defaults
    where defaults.user_id = current_user_id
      and private.can_write_accounting_ledger(defaults.ledger_id);
  else
    select coalesce(array_agg(distinct ledger_id), '{}'::uuid[])
    into selected_ledger_ids
    from unnest(coalesce(p_ledger_ids, '{}'::uuid[])) as ledger_id
    where ledger_id is not null;
  end if;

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

  insert into public.accounting_transactions (
    user_id,
    type,
    amount_cents,
    category,
    note,
    occurred_on
  ) values (
    current_user_id,
    p_type,
    p_amount_cents,
    p_category,
    p_note,
    p_occurred_on
  )
  returning id into new_transaction_id;

  insert into public.accounting_transaction_ledgers (
    transaction_id,
    ledger_id,
    added_by
  )
  select new_transaction_id, ledger_id, current_user_id
  from unnest(selected_ledger_ids) as ledger_id;

  return query
  select txn.*
  from public.accounting_transactions txn
  where txn.id = new_transaction_id;
end;
$$;

revoke execute on function public.create_accounting_transaction_with_ledgers(
  text,
  bigint,
  text,
  text,
  date,
  boolean,
  uuid[]
) from public, anon;

grant execute on function public.create_accounting_transaction_with_ledgers(
  text,
  bigint,
  text,
  text,
  date,
  boolean,
  uuid[]
) to authenticated;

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
  from unnest(selected_ledger_ids) as ledger_id
  on conflict (transaction_id, ledger_id) do nothing;
end;
$$;

revoke execute on function public.set_accounting_transaction_ledgers(uuid, uuid[])
  from public, anon;
grant execute on function public.set_accounting_transaction_ledgers(uuid, uuid[])
  to authenticated;

create or replace function public.replace_accounting_ledger_quick_defaults(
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

  delete from public.accounting_ledger_quick_defaults
  where user_id = current_user_id;

  insert into public.accounting_ledger_quick_defaults (user_id, ledger_id)
  select current_user_id, ledger_id
  from unnest(selected_ledger_ids) as ledger_id;
end;
$$;

revoke execute on function public.replace_accounting_ledger_quick_defaults(uuid[])
  from public, anon;
grant execute on function public.replace_accounting_ledger_quick_defaults(uuid[])
  to authenticated;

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
  matched_invite public.accounting_ledger_invites%rowtype;
begin
  if current_user_id is null then
    raise exception 'UNAUTHORIZED' using errcode = '42501';
  end if;

  if char_length(btrim(p_display_name)) not between 1 and 100 then
    raise exception 'INVALID_DISPLAY_NAME' using errcode = '22023';
  end if;

  select invite.*
  into matched_invite
  from public.accounting_ledger_invites invite
  where invite.token_hash = extensions.digest(convert_to(p_token, 'UTF8'), 'sha256')
  for update;

  if matched_invite.id is null then
    raise exception 'INVITE_INVALID' using errcode = '22023';
  end if;

  if matched_invite.revoked_at is not null then
    raise exception 'INVITE_REVOKED' using errcode = '22023';
  end if;

  if matched_invite.accepted_at is not null then
    raise exception 'INVITE_USED' using errcode = '22023';
  end if;

  if matched_invite.expires_at <= now() then
    raise exception 'INVITE_EXPIRED' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.accounting_ledgers ledger
    where ledger.id = matched_invite.ledger_id
      and ledger.owner_user_id = current_user_id
  ) then
    insert into public.accounting_ledger_members (
      ledger_id,
      user_id,
      role,
      display_name
    ) values (
      matched_invite.ledger_id,
      current_user_id,
      matched_invite.role,
      btrim(p_display_name)
    )
    on conflict (ledger_id, user_id) do update
    set
      role = case
        when public.accounting_ledger_members.role = 'editor' then 'editor'
        else excluded.role
      end,
      display_name = excluded.display_name;
  end if;

  update public.accounting_ledger_invites
  set accepted_at = now(), accepted_by = current_user_id
  where id = matched_invite.id;

  return matched_invite.ledger_id;
end;
$$;

revoke execute on function public.accept_accounting_ledger_invite(text, text)
  from public, anon;
grant execute on function public.accept_accounting_ledger_invite(text, text)
  to authenticated;
