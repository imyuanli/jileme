"use client"

import type { ReactNode } from "react"
import { useState } from "react"
import { usePathname } from "next/navigation"
import { mutate } from "swr"

import { AccountingEntryDrawer } from "@/components/accounting/accounting-entry-drawer"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { WorkbenchMobileTabbar } from "@/components/workbench/workbench-mobile-tabbar"
import { WorkbenchSidebar } from "@/components/workbench/workbench-sidebar"
import type { CreateAccountingTransactionInput } from "@/lib/api/accounting"
import { createAccountingTransaction } from "@/lib/api/accounting"

type WorkbenchShellProps = {
  children: ReactNode
}

function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function WorkbenchShell({ children }: WorkbenchShellProps) {
  const pathname = usePathname()
  const [accountingOpen, setAccountingOpen] = useState(false)
  const isAccounting = isActivePath(pathname, "/accounting")

  async function handleAccountingSubmit(input: CreateAccountingTransactionInput) {
    await createAccountingTransaction(input)
    await Promise.all([
      mutate((key) => typeof key === "string" && key.startsWith("/api/timeline?")),
      mutate((key) => typeof key === "string" && key.startsWith("/api/accounting?")),
    ])
  }

  function openAccountingEntry() {
    setAccountingOpen(true)
  }

  return (
    <SidebarProvider className="h-svh overflow-hidden">
      <WorkbenchSidebar
        pathname={pathname}
        isAccounting={isAccounting}
        onAccountingOpen={openAccountingEntry}
      />
      <SidebarInset className="h-svh min-h-0 min-w-0 overflow-hidden">
        <div className="h-full min-h-0 w-full overflow-y-auto p-4 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:p-6 sm:pb-[calc(5rem+env(safe-area-inset-bottom))] lg:p-8 lg:pb-8">
          {children}
        </div>
      </SidebarInset>

      <WorkbenchMobileTabbar
        pathname={pathname}
        isAccounting={isAccounting}
        onAccountingOpen={openAccountingEntry}
      />

      <AccountingEntryDrawer
        open={accountingOpen}
        onOpenChange={setAccountingOpen}
        onSubmit={handleAccountingSubmit}
      />
    </SidebarProvider>
  )
}
