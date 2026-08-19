import { AccountingDashboard } from "@/components/accounting/accounting-dashboard"
import { AppPageShell } from "@/components/app/app-page-shell"

export default function AccountingPage() {
  return (
    <AppPageShell title="明细" backLabel="返回">
      <AccountingDashboard />
    </AppPageShell>
  )
}
