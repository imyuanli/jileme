import type { ReactNode } from "react"
import type { Metadata } from "next"

import { AccountingEntryProvider } from "@/components/accounting/accounting-entry-provider"
import { AccountingSidebar } from "@/components/accounting/accounting-sidebar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { requireCurrentUser } from "@/lib/server/auth"

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
}

export default async function AccountingLayout({ children }: { children: ReactNode }) {
  await requireCurrentUser()

  return (
    <AccountingEntryProvider>
      <SidebarProvider className="h-svh overflow-hidden">
        <AccountingSidebar />
        <SidebarInset className="h-svh min-h-0 min-w-0 overflow-hidden">{children}</SidebarInset>
      </SidebarProvider>
    </AccountingEntryProvider>
  )
}
