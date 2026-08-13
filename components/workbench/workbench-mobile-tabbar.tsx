"use client"

import Link from "next/link"
import { UserRound } from "lucide-react"

import { useAccountingEntry } from "@/components/accounting/accounting-entry-provider"
import { ACCOUNTING_NAVIGATION, WORKBENCH_NAVIGATION } from "@/lib/constants/workbench"
import { cn } from "@/lib/utils"

type WorkbenchMobileTabbarProps = {
  pathname: string
  isAccounting: boolean
}

function isActivePath(pathname: string, href: string) {
  const path = href.split("#")[0]

  return pathname === path || (path !== "/" && pathname.startsWith(`${path}/`))
}

export function WorkbenchMobileTabbar({ pathname, isAccounting }: WorkbenchMobileTabbarProps) {
  const { openAccountingEntry } = useAccountingEntry()

  if (isAccounting) {
    const mobileItems = ACCOUNTING_NAVIGATION.filter((item) =>
      ["概览", "快速记账", "账本", "预算"].includes(item.label)
    )

    return (
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-3 pt-2 pb-[calc(0.6rem+env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4 items-end gap-1">
          {mobileItems.map((item) => {
            const Icon = item.icon

            if (item.action === "openAccountingEntry") {
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={openAccountingEntry}
                  className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-md bg-primary text-[10px] font-medium text-primary-foreground transition-colors"
                >
                  <Icon aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              )
            }

            return (
              <Link
                key={item.label}
                href={item.href}
                className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-md text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
              >
                <Icon aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    )
  }

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-3 pt-2 pb-[calc(0.6rem+env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
      <div className="mx-auto grid max-w-md grid-cols-4 items-end gap-1">
        {WORKBENCH_NAVIGATION.map((item) => {
          const Icon = item.icon

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 rounded-md text-[10px] font-medium transition-colors",
                isActivePath(pathname, item.href)
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              )}
              aria-label={item.label}
            >
              <Icon aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          )
        })}
        <Link
          href="/me"
          className={cn(
            "flex min-h-14 flex-col items-center justify-center gap-1 rounded-md text-[10px] font-medium transition-colors",
            isActivePath(pathname, "/me")
              ? "bg-muted text-foreground"
              : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
          )}
          aria-label="我的"
        >
          <UserRound aria-hidden="true" />
          <span>我的</span>
        </Link>
      </div>
    </nav>
  )
}
