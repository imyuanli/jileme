begin;

select plan(8);

insert into auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
) values
  (
    '10000000-0000-0000-0000-000000000011',
    'authenticated',
    'authenticated',
    'agent-owner@example.com',
    '',
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '10000000-0000-0000-0000-000000000012',
    'authenticated',
    'authenticated',
    'agent-outsider@example.com',
    '',
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  );

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000011","role":"authenticated"}',
  true
);

insert into public.agent_conversations (id, user_id)
values (
  '20000000-0000-0000-0000-000000000011',
  '10000000-0000-0000-0000-000000000011'
);

select is(
  (
    select active_operation
    from public.agent_conversations
    where id = '20000000-0000-0000-0000-000000000011'
  ),
  null::jsonb,
  'Active operation defaults to null'
);

select is(
  (
    select active_operation_version
    from public.agent_conversations
    where id = '20000000-0000-0000-0000-000000000011'
  ),
  0::bigint,
  'Active operation version defaults to zero'
);

select throws_ok(
  $$
    update public.agent_conversations
    set active_operation = '[]'::jsonb
    where id = '20000000-0000-0000-0000-000000000011'
  $$,
  '23514',
  null,
  'Active operation must be a JSON object'
);

select is(
  public.set_agent_active_operation(
    '20000000-0000-0000-0000-000000000011',
    0,
    '{"version":1,"kind":"record_action"}'::jsonb
  ),
  1::bigint,
  'Matching version updates the active operation'
);

select is(
  public.set_agent_active_operation(
    '20000000-0000-0000-0000-000000000011',
    0,
    null
  ),
  null::bigint,
  'Stale version cannot overwrite the active operation'
);

select is(
  (
    select active_operation_version
    from public.agent_conversations
    where id = '20000000-0000-0000-0000-000000000011'
  ),
  1::bigint,
  'Stale update leaves the current version unchanged'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000012","role":"authenticated"}',
  true
);

select is(
  (
    select count(*)::integer
    from public.agent_conversations
    where id = '20000000-0000-0000-0000-000000000011'
  ),
  0,
  'Another user cannot read the conversation'
);

select is(
  public.set_agent_active_operation(
    '20000000-0000-0000-0000-000000000011',
    1,
    null
  ),
  null::bigint,
  'Another user cannot update the active operation'
);

select * from finish();
rollback;
