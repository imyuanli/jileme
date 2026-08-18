begin;

select plan(15);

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
    '10000000-0000-0000-0000-000000000001',
    'authenticated',
    'authenticated',
    'owner@example.com',
    '',
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '10000000-0000-0000-0000-000000000002',
    'authenticated',
    'authenticated',
    'editor@example.com',
    '',
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '10000000-0000-0000-0000-000000000003',
    'authenticated',
    'authenticated',
    'viewer@example.com',
    '',
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '10000000-0000-0000-0000-000000000004',
    'authenticated',
    'authenticated',
    'outsider@example.com',
    '',
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  );

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}',
  true
);

insert into public.accounting_ledgers (id, owner_user_id, owner_label, name)
values (
  '20000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  'owner@example.com',
  '家庭账本'
);

select is(
  (select count(*)::integer from public.accounting_ledgers),
  1,
  'Owner can create and view a ledger'
);

reset role;

insert into public.accounting_ledger_members (ledger_id, user_id, role, display_name)
values
  (
    '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000002',
    'editor',
    'editor@example.com'
  ),
  (
    '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000003',
    'viewer',
    'viewer@example.com'
  );

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}',
  true
);

select is(
  (select count(*)::integer from public.accounting_ledger_members),
  2,
  'Owner can view ledger members'
);

insert into public.accounting_ledger_invites (
  ledger_id,
  token_hash,
  role,
  created_by,
  expires_at
) values (
  '20000000-0000-0000-0000-000000000001',
  extensions.digest(convert_to('test-invite-token', 'UTF8'), 'sha256'),
  'viewer',
  '10000000-0000-0000-0000-000000000001',
  now() + interval '7 days'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000004","role":"authenticated"}',
  true
);

select is(
  (select count(*)::integer from public.accounting_ledgers),
  0,
  'Outsider cannot view the ledger'
);

select lives_ok(
  $$
    select public.accept_accounting_ledger_invite(
      'test-invite-token',
      'outsider@example.com'
    )
  $$,
  'A signed-in user can accept a valid one-time invite'
);

select is(
  (
    select role
    from public.accounting_ledger_members
    where ledger_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000004'
  ),
  'viewer',
  'Accepting an invite creates the requested membership'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}',
  true
);

select is(
  (select count(*)::integer from public.accounting_ledgers),
  1,
  'Editor can view the ledger'
);

insert into public.accounting_ledger_quick_defaults (user_id, ledger_id)
values (
  '10000000-0000-0000-0000-000000000002',
  '20000000-0000-0000-0000-000000000001'
);

select is(
  (select count(*)::integer from public.accounting_ledger_quick_defaults),
  1,
  'Editor can select a quick default ledger'
);

select lives_ok(
  $$
    select public.create_accounting_transaction_with_ledgers(
      'expense',
      1200,
      'food',
      '午餐',
      current_date,
      true,
      '{}'::uuid[]
    )
  $$,
  'Editor can atomically create a transaction in a writable default ledger'
);

reset role;

select is(
  (
    select count(*)::integer
    from public.accounting_transaction_ledgers
    where ledger_id = '20000000-0000-0000-0000-000000000001'
  ),
  1,
  'Atomic create adds exactly one ledger relation'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}',
  true
);

select is(
  (select count(*)::integer from public.accounting_transactions),
  1,
  'Viewer can read a transaction shared through the ledger'
);

select throws_ok(
  $$
    select public.create_accounting_transaction_with_ledgers(
      'expense',
      500,
      'food',
      '只读写入',
      current_date,
      false,
      array['20000000-0000-0000-0000-000000000001'::uuid]
    )
  $$,
  '42501',
  'LEDGER_FORBIDDEN',
  'Viewer cannot add a transaction to the ledger'
);

reset role;

update public.accounting_ledger_members
set role = 'viewer'
where ledger_id = '20000000-0000-0000-0000-000000000001'
  and user_id = '10000000-0000-0000-0000-000000000002';

select is(
  (
    select count(*)::integer
    from public.accounting_ledger_quick_defaults
    where user_id = '10000000-0000-0000-0000-000000000002'
  ),
  0,
  'Changing an editor to viewer removes the quick default'
);

delete from public.accounting_transaction_ledgers
where ledger_id = '20000000-0000-0000-0000-000000000001';

select is(
  (select count(*)::integer from public.accounting_transactions),
  1,
  'Removing a ledger relation preserves the original transaction'
);

delete from public.accounting_ledgers
where id = '20000000-0000-0000-0000-000000000001';

select is(
  (select count(*)::integer from public.accounting_transactions),
  1,
  'Deleting a ledger preserves the original transaction'
);

select is(
  (select count(*)::integer from public.accounting_ledger_members),
  0,
  'Deleting a ledger cascades its membership rows'
);

select * from finish();

rollback;
