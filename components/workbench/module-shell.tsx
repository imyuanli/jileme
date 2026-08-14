"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { ChevronLeft } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type ModuleShellTab = {
  label: string
  icon: LucideIcon
  href?: string
  onSelect?: () => void
  disabled?: boolean
}

type ModuleShellProps = {
  title: string
  children: ReactNode
  activePath?: string
  backHref?: string
  backLabel?: string
  className?: string
  contentClassName?: string
  headerRight?: ReactNode
  showHeader?: boolean
  showTabbar?: boolean
  tabs?: ModuleShellTab[]
}

function isActiveTab(activePath: string | undefined, href: string | undefined) {
  if (!activePath || !href) return false

  return activePath === href
}

export function ModuleShell({
  title,
  children,
  activePath,
  backHref,
  backLabel = "返回",
  className,
  contentClassName,
  headerRight,
  showHeader = true,
  showTabbar = true,
  tabs = [],
}: ModuleShellProps) {
  const visibleTabs = tabs.filter((tab) => !tab.disabled)
  const hasTabbar = showTabbar && visibleTabs.length > 0

  return (
    <section className={cn("flex h-full min-h-0 w-full flex-col bg-background", className)}>
      {showHeader ? (
        <header className="relative flex h-12 shrink-0 items-center border-b border-border bg-background px-3 lg:hidden">
          <div className="flex min-w-0 flex-1 items-center justify-start">
            {backHref ? (
              <Button
                variant="ghost"
                size="icon-sm"
                render={<Link href={backHref} />}
                aria-label={backLabel}
                title={backLabel}
              >
                <ChevronLeft />
              </Button>
            ) : null}
          </div>
          <h1 className="pointer-events-none absolute inset-x-16 truncate text-center text-sm font-semibold">
            {title}
          </h1>
          <div className="flex min-w-0 flex-1 items-center justify-end">{headerRight}</div>
        </header>
      ) : null}

      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8",
          hasTabbar ? "pb-4 sm:pb-6 lg:pb-8" : "pb-[calc(1rem+env(safe-area-inset-bottom))]",
          contentClassName
        )}
      >
        {children}
      </div>

      {hasTabbar ? (
        <nav className="shrink-0 border-t border-border bg-background/95 px-3 pt-2 pb-[calc(0.6rem+env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
          <div className="mx-auto grid max-w-md grid-cols-4 items-end gap-1">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon
              const active = isActiveTab(activePath, tab.href)

              if (tab.onSelect) {
                return (
                  <button
                    key={tab.label}
                    type="button"
                    onClick={tab.onSelect}
                    className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-md bg-primary text-[10px] font-medium text-primary-foreground transition-colors"
                  >
                    <Icon aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                )
              }

              if (!tab.href) return null

              return (
                <Link
                  key={tab.label}
                  href={tab.href}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-1 rounded-md text-[10px] font-medium transition-colors",
                    active
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                  )}
                  aria-label={tab.label}
                >
                  <Icon aria-hidden="true" />
                  <span>{tab.label}</span>
                </Link>
              )
            })}
          </div>
        </nav>
      ) : null}
    </section>
  )
}
