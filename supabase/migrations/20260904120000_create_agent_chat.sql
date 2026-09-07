begin;

create table public.agent_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  context_summary jsonb not null default '{}'::jsonb
    check (jsonb_typeof(context_summary) = 'object'),
  summary_through_position bigint not null default 0 check (summary_through_position >= 0),
  summary_version integer not null default 1 check (summary_version > 0),
  input_tokens bigint not null default 0 check (input_tokens >= 0),
  output_tokens bigint not null default 0 check (output_tokens >= 0),
  active_run_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  unique (user_id),
  unique (id, user_id)
);

create table public.agent_messages (
  id uuid primary key default gen_random_uuid(),
  position bigint generated always as identity unique,
  conversation_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  ui_message_id text not null check (char_length(ui_message_id) between 1 and 120),
  role text not null check (role in ('user', 'assistant')),
  parts jsonb not null check (jsonb_typeof(parts) = 'array'),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  status text not null default 'completed'
    check (status in ('streaming', 'completed', 'failed')),
  has_pending_approval boolean not null default false,
  input_tokens bigint not null default 0 check (input_tokens >= 0),
  output_tokens bigint not null default 0 check (output_tokens >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (conversation_id, user_id)
    references public.agent_conversations(id, user_id) on delete cascade,
  unique (conversation_id, ui_message_id)
);

create index agent_messages_conversation_position_idx
  on public.agent_messages (conversation_id, position desc);

create index agent_messages_pending_approval_idx
  on public.agent_messages (conversation_id, position)
  where has_pending_approval;

alter table public.agent_conversations enable row level security;
alter table public.agent_messages enable row level security;

revoke all on public.agent_conversations from anon, authenticated;
revoke all on public.agent_messages from anon, authenticated;

grant select, insert, update, delete on public.agent_conversations to authenticated;
grant select, insert, update, delete on public.agent_messages to authenticated;
grant usage, select on sequence public.agent_messages_position_seq to authenticated;

create policy "Users can access their agent conversation"
  on public.agent_conversations
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can access their agent messages"
  on public.agent_messages
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter table public.accounting_transactions
  add column client_event_id text;

create unique index accounting_transactions_client_event_idx
  on public.accounting_transactions (user_id, client_event_id)
  where client_event_id is not null;

alter table public.goal_progress_entries
  add column client_event_id text;

create unique index goal_progress_entries_client_event_idx
  on public.goal_progress_entries (goal_id, client_event_id)
  where client_event_id is not null;

drop function public.create_accounting_transaction_with_ledgers(
  text,
  bigint,
  text,
  text,
  date,
  boolean,
  uuid[]
);

create function public.create_accounting_transaction_with_ledgers(
  p_type text,
  p_amount_cents bigint,
  p_category text,
  p_note text,
  p_occurred_on date,
  p_use_quick_defaults boolean,
  p_ledger_ids uuid[] default '{}'::uuid[],
  p_client_event_id text default null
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
  inserted_transaction boolean := false;
begin
  if current_user_id is null then
    raise exception 'UNAUTHORIZED' using errcode = '42501';
  end if;

  if p_client_event_id is not null then
    select txn.id
    into new_transaction_id
    from public.accounting_transactions txn
    where txn.user_id = current_user_id
      and txn.client_event_id = p_client_event_id;

    if new_transaction_id is not null then
      return query
      select txn.*
      from public.accounting_transactions txn
      where txn.id = new_transaction_id;
      return;
    end if;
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
    occurred_on,
    client_event_id
  ) values (
    current_user_id,
    p_type,
    p_amount_cents,
    p_category,
    p_note,
    p_occurred_on,
    p_client_event_id
  )
  on conflict (user_id, client_event_id) where client_event_id is not null do nothing
  returning id into new_transaction_id;

  if new_transaction_id is null then
    select txn.id
    into new_transaction_id
    from public.accounting_transactions txn
    where txn.user_id = current_user_id
      and txn.client_event_id = p_client_event_id;
  else
    inserted_transaction := true;
  end if;

  if inserted_transaction then
    insert into public.accounting_transaction_ledgers (
      transaction_id,
      ledger_id,
      added_by
    )
    select new_transaction_id, ledger_id, current_user_id
    from unnest(selected_ledger_ids) as ledger_id;
  end if;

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
  uuid[],
  text
) from public, anon;

grant execute on function public.create_accounting_transaction_with_ledgers(
  text,
  bigint,
  text,
  text,
  date,
  boolean,
  uuid[],
  text
) to authenticated;

create function public.set_goal_progress(
  p_goal_id uuid,
  p_value numeric,
  p_note text,
  p_recorded_on date,
  p_client_event_id text default null
)
returns setof public.goal_progress_entries
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  target numeric;
  progress_entry_id uuid;
begin
  select goal.target_value
  into target
  from public.goals goal
  where goal.id = p_goal_id
    and goal.user_id = current_user_id;

  if target is null then
    raise exception 'GOAL_NOT_FOUND' using errcode = '42501';
  end if;

  if p_client_event_id is not null then
    select entry.id
    into progress_entry_id
    from public.goal_progress_entries entry
    where entry.goal_id = p_goal_id
      and entry.client_event_id = p_client_event_id;
  end if;

  if progress_entry_id is null then
    insert into public.goal_progress_entries (
      goal_id,
      user_id,
      value,
      note,
      recorded_on,
      client_event_id
    ) values (
      p_goal_id,
      current_user_id,
      greatest(p_value, 0),
      trim(coalesce(p_note, '')),
      p_recorded_on,
      p_client_event_id
    )
    on conflict (goal_id, client_event_id) where client_event_id is not null do nothing
    returning id into progress_entry_id;

    if progress_entry_id is null then
      select entry.id
      into progress_entry_id
      from public.goal_progress_entries entry
      where entry.goal_id = p_goal_id
        and entry.client_event_id = p_client_event_id;
    end if;
  end if;

  update public.goals
  set
    current_value = greatest(p_value, 0),
    status = case when greatest(p_value, 0) >= target then 'completed' else 'active' end,
    updated_at = now()
  where id = p_goal_id
    and user_id = current_user_id;

  return query
  select entry.*
  from public.goal_progress_entries entry
  where entry.id = progress_entry_id;
end;
$$;

revoke execute on function public.set_goal_progress(uuid, numeric, text, date, text)
  from public, anon;
grant execute on function public.set_goal_progress(uuid, numeric, text, date, text)
  to authenticated;

commit;
