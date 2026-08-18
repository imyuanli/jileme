import type { ReactNode } from "react"

import { AccountingMobileTabbar } from "@/components/accounting/accounting-mobile-tabbar"

export default function AccountingTabsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden">
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      <AccountingMobileTabbar />
    </div>
  )
}
