import { AccountingLedgerDetail } from "@/components/accounting/accounting-ledger-detail"

export default async function AccountingLedgerPage({
  params,
}: {
  params: Promise<{ ledgerId: string }>
}) {
  const { ledgerId } = await params
  return <AccountingLedgerDetail ledgerId={ledgerId} />
}
