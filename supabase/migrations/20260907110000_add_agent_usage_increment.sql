begin;

create function public.increment_agent_usage(
  p_conversation_id uuid,
  p_input_tokens bigint,
  p_output_tokens bigint
)
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.agent_conversations
  set
    input_tokens = input_tokens + greatest(p_input_tokens, 0),
    output_tokens = output_tokens + greatest(p_output_tokens, 0),
    updated_at = now()
  where id = p_conversation_id
    and user_id = (select auth.uid());
$$;

revoke execute on function public.increment_agent_usage(uuid, bigint, bigint)
  from public, anon;
grant execute on function public.increment_agent_usage(uuid, bigint, bigint)
  to authenticated;

commit;
