"use client"

import type { ReactNode } from "react"
import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { mutate } from "swr"
import { BookOpenText, Plus, UserRound } from "lucide-react"

import { AccountingEntryDrawer } from "@/components/accounting/accounting-entry-drawer"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { CreateAccountingTransactionInput } from "@/lib/api/accounting"
import { createAccountingTransaction } from "@/lib/api/accounting"
import { QUICK_RECORD_ACTIONS, WORKBENCH_NAVIGATION } from "@/lib/constants/workbench"
import { cn } from "@/lib/utils"

type WorkbenchShellProps = {
  children: ReactNode
  email: string
}

function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

function QuickRecordMenu({
  mobile = false,
  onAccountingOpen,
}: {
  mobile?: boolean
  onAccountingOpen: () => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            className={cn(
              "bg-primary text-primary-foreground hover:bg-primary/90",
              mobile
                ? "h-14 w-full flex-col gap-1 text-[10px] [&_svg]:size-5!"
                : "h-11 w-full justify-center gap-2 text-sm"
            )}
            aria-label="打开快捷记录菜单"
          />
        }
      >
        <Plus aria-hidden="true" />
        <span>{mobile ? "记录" : "新建记录"}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={mobile ? "top" : "right"}
        align={mobile ? "center" : "start"}
        sideOffset={12}
        className="w-56"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>快捷记录</DropdownMenuLabel>
          {QUICK_RECORD_ACTIONS.map((action) => {
            const ActionIcon = action.icon

            return action.active ? (
              <DropdownMenuItem key={action.name} onClick={onAccountingOpen}>
                <ActionIcon />
                <span>{action.name}</span>
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem key={action.name} disabled>
                <ActionIcon />
                <span>{action.name}</span>
                <DropdownMenuShortcut>待开放</DropdownMenuShortcut>
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function WorkbenchShell({ children, email }: WorkbenchShellProps) {
  const pathname = usePathname()
  const [accountingOpen, setAccountingOpen] = useState(false)
  const isHomePage = isActivePath(pathname, "/home")

  async function handleAccountingSubmit(input: CreateAccountingTransactionInput) {
    await createAccountingTransaction(input)
    await Promise.all([
      mutate((key) => typeof key === "string" && key.startsWith("/api/timeline?")),
      mutate((key) => typeof key === "string" && key.startsWith("/api/accounting?")),
    ])
  }

  return (
    <div
      className={cn(
        "bg-background text-foreground lg:bg-muted lg:p-6 xl:p-8",
        isHomePage ? "h-dvh overflow-hidden" : "min-h-dvh"
      )}
    >
      <div
        className={cn(
          "mx-auto flex w-full max-w-[1440px] overflow-hidden bg-card lg:rounded-xl lg:shadow-xs lg:ring-1 lg:ring-foreground/10",
          isHomePage
            ? "h-dvh lg:h-[calc(100dvh-3rem)] xl:h-[calc(100dvh-4rem)]"
            : "min-h-dvh lg:min-h-[calc(100dvh-3rem)] xl:min-h-[calc(100dvh-4rem)]"
        )}
      >
        <aside className="hidden w-64 shrink-0 border-r border-sidebar-border bg-sidebar px-6 py-7 text-sidebar-foreground lg:flex lg:flex-col">
          <Link href="/home" className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <BookOpenText className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-base font-semibold">jileme</span>
              <span className="block text-[10px] text-muted-foreground">生活记录工作台</span>
            </span>
          </Link>

          <div className="mt-7">
            <QuickRecordMenu onAccountingOpen={() => setAccountingOpen(true)} />
          </div>

          <nav className="mt-6 flex flex-col gap-1" aria-label="工作台导航">
            {WORKBENCH_NAVIGATION.filter((item) => !item.primary).map((item) => {
              const Icon = item.icon
              const active = isActivePath(pathname, item.href)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                    active
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <Link
            href="/me"
            className="mt-auto flex items-center gap-2 border-t border-sidebar-border pt-5 text-xs text-muted-foreground"
          >
            <UserRound className="size-4" aria-hidden="true" />
            <span className="truncate">{email}</span>
          </Link>
        </aside>
        <main
          className={cn(
            "min-w-0 flex-1",
            isHomePage
              ? "h-full overflow-hidden px-4 pt-4 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:px-6 lg:p-0"
              : "px-4 pt-4 pb-32 sm:px-6 lg:p-8"
          )}
        >
          {children}
        </main>
      </div>

      <AccountingEntryDrawer
        open={accountingOpen}
        onOpenChange={setAccountingOpen}
        onSubmit={handleAccountingSubmit}
      />

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-3 pt-2 pb-[calc(0.6rem+env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5 items-end gap-1">
          {WORKBENCH_NAVIGATION.map((item) => {
            const Icon = item.icon
            const active = isActivePath(pathname, item.href)

            if (item.primary) {
              return (
                <QuickRecordMenu
                  key={item.href}
                  mobile
                  onAccountingOpen={() => setAccountingOpen(true)}
                />
              )
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 rounded-md text-[10px] font-medium transition-colors",
                  active
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                )}
                aria-label={item.label}
              >
                <Icon className="size-5" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
