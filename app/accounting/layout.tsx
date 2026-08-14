import type { ReactNode } from "react"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"

import { AccountingEntryProvider } from "@/components/accounting/accounting-entry-provider"
import { AccountingMobileTabbar } from "@/components/accounting/accounting-mobile-tabbar"
import { AccountingSidebar } from "@/components/accounting/accounting-sidebar"
import { Button } from "@/components/ui/button"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { requireCurrentUser } from "@/lib/server/auth"

export default async function AccountingLayout({ children }: { children: ReactNode }) {
  await requireCurrentUser()

  return (
    <AccountingEntryProvider>
      <SidebarProvider className="h-svh overflow-hidden">
        <AccountingSidebar />
        <SidebarInset className="h-svh min-h-0 min-w-0 overflow-hidden">
          <header className="relative flex h-12 shrink-0 items-center border-b border-border bg-background px-3 lg:hidden">
            <div className="flex min-w-0 flex-1 items-center justify-start">
              <Button
                variant="ghost"
                size="icon-sm"
                render={<Link href="/console" />}
                aria-label="返回控制台"
                title="返回控制台"
              >
                <ChevronLeft />
              </Button>
            </div>
            <h1 className="pointer-events-none absolute inset-x-16 truncate text-center text-sm font-semibold">
              记账
            </h1>
            <div className="flex min-w-0 flex-1 items-center justify-end" />
          </header>
          <main className="min-h-0 w-full flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            {children}
          </main>
          <AccountingMobileTabbar />
        </SidebarInset>
      </SidebarProvider>
    </AccountingEntryProvider>
  )
}
