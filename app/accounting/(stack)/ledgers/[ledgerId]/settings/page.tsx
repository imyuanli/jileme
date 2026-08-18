import { AccountingLedgerSettings } from "@/components/accounting/accounting-ledger-settings"

export default async function AccountingLedgerSettingsPage({
  params,
}: {
  params: Promise<{ ledgerId: string }>
}) {
  const { ledgerId } = await params
  return <AccountingLedgerSettings ledgerId={ledgerId} />
}
