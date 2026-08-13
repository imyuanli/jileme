"use client"

import type { ReactNode } from "react"
import { usePathname } from "next/navigation"

import { AccountingEntryProvider } from "@/components/accounting/accounting-entry-provider"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { WorkbenchMobileHeader } from "@/components/workbench/workbench-mobile-header"
import { WorkbenchMobileTabbar } from "@/components/workbench/workbench-mobile-tabbar"
import { WorkbenchSidebar } from "@/components/workbench/workbench-sidebar"

type WorkbenchShellProps = {
  children: ReactNode
}

function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function WorkbenchShell({ children }: WorkbenchShellProps) {
  const pathname = usePathname()
  const isAccounting = isActivePath(pathname, "/accounting")

  return (
    <AccountingEntryProvider>
      <SidebarProvider className="h-svh overflow-hidden">
        <WorkbenchSidebar pathname={pathname} isAccounting={isAccounting} />
        <SidebarInset className="h-svh min-h-0 min-w-0 overflow-hidden">
          <WorkbenchMobileHeader isAccounting={isAccounting} />
          <div className="min-h-0 w-full flex-1 overflow-y-auto p-4 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:p-6 sm:pb-[calc(5rem+env(safe-area-inset-bottom))] lg:p-8 lg:pb-8">
            {children}
          </div>
        </SidebarInset>

        <WorkbenchMobileTabbar pathname={pathname} isAccounting={isAccounting} />
      </SidebarProvider>
    </AccountingEntryProvider>
  )
}
