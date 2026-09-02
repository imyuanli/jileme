import type { ReactNode } from "react"
import type { Metadata } from "next"

import { AccountingEntryProvider } from "@/components/accounting/accounting-entry-provider"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { ConsoleMobileTabbar } from "@/components/console/console-mobile-tabbar"
import { ConsoleSidebar } from "@/components/console/console-sidebar"
import { requireCurrentUser } from "@/lib/server/auth"

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
}

export default async function ConsoleLayout({ children }: { children: ReactNode }) {
  await requireCurrentUser()

  return (
    <AccountingEntryProvider>
      <SidebarProvider className="h-svh overflow-hidden">
        <ConsoleSidebar />
        <SidebarInset className="h-svh min-h-0 min-w-0 overflow-hidden">
          <main className="min-h-0 w-full flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            {children}
          </main>
          <ConsoleMobileTabbar />
        </SidebarInset>
      </SidebarProvider>
    </AccountingEntryProvider>
  )
}
