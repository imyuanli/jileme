import { AppHeader } from "@/components/app/app-header"
import { AccountingDashboard } from "@/components/accounting/accounting-dashboard"

export default function AccountingPage() {
  return (
    <>
      <AppHeader title="明细" backLabel="返回" />
      <div className="p-4 sm:p-6 lg:p-8">
        <AccountingDashboard />
      </div>
    </>
  )
}
