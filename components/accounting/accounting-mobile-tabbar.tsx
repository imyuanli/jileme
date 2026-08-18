"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Plus } from "lucide-react"

import { useAccountingEntry } from "@/components/accounting/accounting-entry-provider"
import { ACCOUNTING_NAVIGATION } from "@/lib/constants/accounting-navigation"
import { cn } from "@/lib/utils"

function isActivePath(pathname: string, href: string) {
  return href === "/accounting" ? pathname === href : pathname.startsWith(href)
}

export function AccountingMobileTabbar() {
  const pathname = usePathname()
  const { openAccountingEntry } = useAccountingEntry()

  return (
    <nav className="shrink-0 border-t border-border bg-background/95 px-3 pt-2 pb-[calc(0.6rem+env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
      <div className="mx-auto grid max-w-md grid-cols-[1fr_auto_1fr] items-center gap-3">
        {ACCOUNTING_NAVIGATION.map((item, index) => {
          const Icon = item.icon

          const tab = (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-md text-[10px] font-medium transition-colors",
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

          if (index === 0) return tab

          return [
            <button
              key="quick-entry"
              type="button"
              onClick={() => openAccountingEntry()}
              className="flex size-14 items-center justify-center self-center rounded-full bg-primary text-primary-foreground shadow-md shadow-primary/20 transition-transform active:scale-95"
              aria-label="快速记账"
              title="快速记账"
            >
              <Plus className="size-6" aria-hidden="true" />
            </button>,
            tab,
          ]
        })}
      </div>
    </nav>
  )
}
