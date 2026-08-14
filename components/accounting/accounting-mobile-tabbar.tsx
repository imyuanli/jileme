"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { useAccountingEntry } from "@/components/accounting/accounting-entry-provider"
import { ACCOUNTING_NAVIGATION } from "@/lib/constants/accounting-navigation"
import { cn } from "@/lib/utils"

function isActivePath(pathname: string, href: string) {
  return pathname === href
}

export function AccountingMobileTabbar() {
  const pathname = usePathname()
  const { openAccountingEntry } = useAccountingEntry()

  return (
    <nav className="shrink-0 border-t border-border bg-background/95 px-3 pt-2 pb-[calc(0.6rem+env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
      <div className="mx-auto grid max-w-md grid-cols-4 items-end gap-1">
        {ACCOUNTING_NAVIGATION.map((item) => {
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
      </div>
    </nav>
  )
}
