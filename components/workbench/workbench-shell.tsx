"use client"

import type { ReactNode } from "react"
import { usePathname } from "next/navigation"

import { AccountingEntryProvider } from "@/components/accounting/accounting-entry-provider"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { WorkbenchMobileTabbar } from "@/components/workbench/workbench-mobile-tabbar"
import { WorkbenchSidebar } from "@/components/workbench/workbench-sidebar"
import { cn } from "@/lib/utils"

type WorkbenchShellProps = {
  children: ReactNode
  contentMode?: "workbench" | "module"
}

function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function WorkbenchShell({ children, contentMode = "workbench" }: WorkbenchShellProps) {
  const pathname = usePathname()
  const isAccounting = isActivePath(pathname, "/accounting")
  const isModuleMode = contentMode === "module"

  return (
    <AccountingEntryProvider>
      <SidebarProvider className="h-svh overflow-hidden">
        <WorkbenchSidebar pathname={pathname} isAccounting={isAccounting} />
        <SidebarInset className="h-svh min-h-0 min-w-0 overflow-hidden">
          <div
            className={cn(
              "min-h-0 w-full flex-1",
              isModuleMode
                ? "overflow-hidden"
                : "overflow-y-auto p-4 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:p-6 sm:pb-[calc(5rem+env(safe-area-inset-bottom))] lg:p-8 lg:pb-8"
            )}
          >
            {children}
          </div>
        </SidebarInset>

        {isModuleMode ? null : <WorkbenchMobileTabbar pathname={pathname} />}
      </SidebarProvider>
    </AccountingEntryProvider>
  )
}
