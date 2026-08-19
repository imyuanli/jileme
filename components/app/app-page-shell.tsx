import { Suspense, type ReactNode } from "react"

import { AppBreadcrumbs } from "@/components/app/app-breadcrumbs"
import { AppHeader } from "@/components/app/app-header"
import type { BreadcrumbLabelOverrides } from "@/lib/navigation/app-breadcrumbs"

type AppPageShellProps = {
  title: string
  backLabel?: string
  breadcrumbLabelOverrides?: BreadcrumbLabelOverrides
  mobileAction?: ReactNode
  desktopActions?: ReactNode
  children: ReactNode
}

export function AppPageShell({
  title,
  backLabel,
  breadcrumbLabelOverrides,
  mobileAction,
  desktopActions,
  children,
}: AppPageShellProps) {
  return (
    <div className="min-h-full">
      <AppHeader title={title} backLabel={backLabel} action={mobileAction} />
      <header className="hidden border-b border-border lg:block">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-6 px-6">
          <Suspense fallback={null}>
            <AppBreadcrumbs labelOverrides={breadcrumbLabelOverrides} />
          </Suspense>
          {desktopActions ? (
            <div className="flex shrink-0 items-center gap-2">{desktopActions}</div>
          ) : null}
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl p-6">
        <h1 className="sr-only">{title}</h1>
        {children}
      </main>
    </div>
  )
}
