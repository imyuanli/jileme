"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { UserRound } from "lucide-react"

import { ConsoleMobileRecord } from "@/components/console/console-mobile-record"
import { CONSOLE_NAVIGATION } from "@/lib/constants/console"
import { cn } from "@/lib/utils"

function isActivePath(pathname: string, href: string) {
  const path = href.split("#")[0]

  return pathname === path || (path !== "/" && pathname.startsWith(`${path}/`))
}

export function ConsoleMobileTabbar() {
  const pathname = usePathname()
  const primaryNavigation = CONSOLE_NAVIGATION.filter((item) => item.href !== "/console/insights")
  const insightsNavigation = CONSOLE_NAVIGATION.find((item) => item.href === "/console/insights")

  return (
    <nav className="shrink-0 border-t border-border bg-background/95 px-3 pt-2 pb-[calc(0.6rem+env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
      <div className="mx-auto grid max-w-md grid-cols-5 justify-items-center items-center gap-1">
        {primaryNavigation.map((item) => {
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
        <ConsoleMobileRecord />
        {insightsNavigation ? (
          <Link
            href={insightsNavigation.href}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-1 rounded-md text-[10px] font-medium transition-colors",
              isActivePath(pathname, insightsNavigation.href)
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
            )}
            aria-label={insightsNavigation.label}
          >
            <insightsNavigation.icon aria-hidden="true" />
            <span>{insightsNavigation.label}</span>
          </Link>
        ) : null}
        <Link
          href="/console/me"
          className={cn(
            "flex min-h-14 flex-col items-center justify-center gap-1 rounded-md text-[10px] font-medium transition-colors",
            isActivePath(pathname, "/console/me")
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
