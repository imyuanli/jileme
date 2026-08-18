grant usage on schema private to authenticated;

grant execute on function private.accounting_ledger_role(uuid)
  to authenticated;
grant execute on function private.can_view_accounting_ledger(uuid)
  to authenticated;
grant execute on function private.can_write_accounting_ledger(uuid)
  to authenticated;
grant execute on function private.owns_accounting_ledger(uuid)
  to authenticated;
grant execute on function private.can_view_shared_accounting_transaction(uuid)
  to authenticated;
