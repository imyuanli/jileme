begin;

select plan(22);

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
    'second-editor@example.com',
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

select is(
  (select count(*)::integer from public.accounting_ledger_invite_links),
  1,
  'Creating a ledger creates exactly one reusable invite link'
);

update public.accounting_ledger_invite_links
set
  token = repeat('a', 64),
  created_by = '10000000-0000-0000-0000-000000000001'
where ledger_id = '20000000-0000-0000-0000-000000000001';

select is(
  (
    select token
    from public.accounting_ledger_invite_links
    where ledger_id = '20000000-0000-0000-0000-000000000001'
  ),
  repeat('a', 64),
  'Owner can read and reset the reusable invite link'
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

select is(
  (select count(*)::integer from public.accounting_ledger_invite_links),
  0,
  'Outsider cannot read the reusable invite token'
);

select lives_ok(
  $$
    select public.accept_accounting_ledger_invite(
      repeat('a', 64),
      'outsider@example.com'
    )
  $$,
  'A signed-in user can accept the reusable invite'
);

select is(
  (
    select role
    from public.accounting_ledger_members
    where ledger_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000004'
  ),
  'editor',
  'Every invited user becomes an editor'
);

select lives_ok(
  $$
    select public.accept_accounting_ledger_invite(
      repeat('a', 64),
      'outsider-renamed@example.com'
    )
  $$,
  'Accepting the same invite again is idempotent'
);

select is(
  (
    select count(*)::integer
    from public.accounting_ledger_members
    where ledger_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000004'
  ),
  1,
  'Repeated acceptance does not duplicate membership'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}',
  true
);

select lives_ok(
  $$
    select public.accept_accounting_ledger_invite(
      repeat('a', 64),
      'second-editor@example.com'
    )
  $$,
  'The same invite link can add multiple users'
);

reset role;

select is(
  (
    select count(*)::integer
    from public.accounting_ledger_members
    where ledger_id = '20000000-0000-0000-0000-000000000001'
  ),
  2,
  'Reusable invite creates one membership per user'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}',
  true
);

update public.accounting_ledger_invite_links
set
  token = repeat('b', 64),
  created_by = '10000000-0000-0000-0000-000000000001'
where ledger_id = '20000000-0000-0000-0000-000000000001';

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}',
  true
);

select throws_ok(
  $$
    select public.accept_accounting_ledger_invite(
      repeat('a', 64),
      'editor@example.com'
    )
  $$,
  '22023',
  'INVITE_INVALID',
  'Resetting the link invalidates the previous token'
);

select lives_ok(
  $$
    select public.accept_accounting_ledger_invite(
      repeat('b', 64),
      'editor@example.com'
    )
  $$,
  'The replacement invite token remains reusable'
);

select is(
  (select count(*)::integer from public.accounting_ledger_invite_links),
  0,
  'Editors cannot read the reusable invite token'
);

select lives_ok(
  $$
    select public.create_accounting_transaction_with_ledgers(
      'expense',
      1200,
      'food',
      '午餐',
      current_date,
      false,
      array['20000000-0000-0000-0000-000000000001'::uuid]
    )
  $$,
  'Editor can create their own transaction in the shared ledger'
);

reset role;

select is(
  (
    select count(*)::integer
    from public.accounting_transaction_ledgers
    where ledger_id = '20000000-0000-0000-0000-000000000001'
  ),
  1,
  'Creating a transaction adds one ledger relation'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}',
  true
);

update public.accounting_transactions
set note = 'owner should not edit this'
where user_id = '10000000-0000-0000-0000-000000000002';

select is(
  (
    select note
    from public.accounting_transactions
    where user_id = '10000000-0000-0000-0000-000000000002'
  ),
  '午餐',
  'Ledger owner cannot edit another user transaction'
);

delete from public.accounting_transactions
where user_id = '10000000-0000-0000-0000-000000000002';

select is(
  (
    select count(*)::integer
    from public.accounting_transactions
    where user_id = '10000000-0000-0000-0000-000000000002'
  ),
  1,
  'Ledger owner cannot delete another user transaction'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}',
  true
);

select lives_ok(
  $$
    select public.update_accounting_transaction_with_ledgers(
      (
        select id
        from public.accounting_transactions
        where user_id = '10000000-0000-0000-0000-000000000002'
      ),
      'expense',
      1800,
      'food',
      '晚餐',
      current_date,
      array['20000000-0000-0000-0000-000000000001'::uuid]
    )
  $$,
  'Transaction owner can atomically edit fields and ledger assignments'
);

select is(
  (
    select note
    from public.accounting_transactions
    where user_id = '10000000-0000-0000-0000-000000000002'
  ),
  '晚餐',
  'Atomic edit updates the original transaction'
);

delete from public.accounting_transaction_ledgers
where ledger_id = '20000000-0000-0000-0000-000000000001';

select is(
  (select count(*)::integer from public.accounting_transactions),
  1,
  'Removing a ledger relation preserves the original transaction'
);

delete from public.accounting_transactions
where user_id = '10000000-0000-0000-0000-000000000002';

select is(
  (select count(*)::integer from public.accounting_transactions),
  0,
  'Deleting an owned original transaction removes it completely'
);

select * from finish();

rollback;
