"use client"

import { usePathname } from "next/navigation"

import { AccountingDashboard } from "@/components/accounting/accounting-dashboard"
import { useAccountingEntry } from "@/components/accounting/accounting-entry-provider"
import { ModuleShell, type ModuleShellTab } from "@/components/workbench/module-shell"
import { ACCOUNTING_MOBILE_NAVIGATION } from "@/lib/constants/workbench"

export default function AccountingPage() {
  const pathname = usePathname()
  const { openAccountingEntry } = useAccountingEntry()
  const tabs: ModuleShellTab[] = ACCOUNTING_MOBILE_NAVIGATION.map((item) => ({
    label: item.label,
    icon: item.icon,
    href: item.href,
    onSelect: item.action === "openAccountingEntry" ? openAccountingEntry : undefined,
    disabled: !item.active,
  }))

  return (
    <ModuleShell title="记账" backHref="/home" activePath={pathname} tabs={tabs}>
      <AccountingDashboard />
    </ModuleShell>
  )
}
