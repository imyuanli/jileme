import { Fragment, type ReactNode } from "react"
import Link from "next/link"

import { AppHeader } from "@/components/app/app-header"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

export type AppPageBreadcrumb = {
  label: string
  href?: string
}

type AppPageShellProps = {
  title: string
  backLabel?: string
  breadcrumbs: AppPageBreadcrumb[]
  mobileAction?: ReactNode
  desktopActions?: ReactNode
  children: ReactNode
}

export function AppPageShell({
  title,
  backLabel,
  breadcrumbs,
  mobileAction,
  desktopActions,
  children,
}: AppPageShellProps) {
  return (
    <div className="min-h-full">
      <AppHeader title={title} backLabel={backLabel} action={mobileAction} />
      <header className="hidden border-b border-border lg:block">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-6 px-6">
          <Breadcrumb>
            <BreadcrumbList>
              {breadcrumbs.map((breadcrumb, index) => {
                const isCurrent = index === breadcrumbs.length - 1

                return (
                  <Fragment key={`${breadcrumb.label}-${index}`}>
                    <BreadcrumbItem>
                      {breadcrumb.href && !isCurrent ? (
                        <BreadcrumbLink render={<Link href={breadcrumb.href} />}>
                          {breadcrumb.label}
                        </BreadcrumbLink>
                      ) : (
                        <BreadcrumbPage>{breadcrumb.label}</BreadcrumbPage>
                      )}
                    </BreadcrumbItem>
                    {!isCurrent ? <BreadcrumbSeparator /> : null}
                  </Fragment>
                )
              })}
            </BreadcrumbList>
          </Breadcrumb>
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
