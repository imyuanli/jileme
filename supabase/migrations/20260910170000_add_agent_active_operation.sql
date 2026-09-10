begin;

alter table public.agent_conversations
  add column active_operation jsonb,
  add column active_operation_version bigint not null default 0
    check (active_operation_version >= 0),
  add constraint agent_conversations_active_operation_object_check
    check (active_operation is null or jsonb_typeof(active_operation) = 'object');

create function public.set_agent_active_operation(
  p_conversation_id uuid,
  p_expected_version bigint,
  p_active_operation jsonb
)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  next_version bigint;
begin
  if p_expected_version < 0 then
    raise exception 'INVALID_ACTIVE_OPERATION_VERSION' using errcode = '22023';
  end if;

  if p_active_operation is not null and jsonb_typeof(p_active_operation) <> 'object' then
    raise exception 'INVALID_ACTIVE_OPERATION' using errcode = '22023';
  end if;

  update public.agent_conversations
  set
    active_operation = p_active_operation,
    active_operation_version = active_operation_version + 1,
    updated_at = now()
  where id = p_conversation_id
    and user_id = (select auth.uid())
    and active_operation_version = p_expected_version
  returning active_operation_version into next_version;

  return next_version;
end;
$$;

revoke execute on function public.set_agent_active_operation(uuid, bigint, jsonb)
  from public, anon;
grant execute on function public.set_agent_active_operation(uuid, bigint, jsonb)
  to authenticated;

commit;
