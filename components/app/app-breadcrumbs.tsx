"use client"

import { Fragment } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import {
  resolveAppBreadcrumbs,
  type BreadcrumbLabelOverrides,
} from "@/lib/navigation/app-breadcrumbs"

type AppBreadcrumbsProps = {
  labelOverrides?: BreadcrumbLabelOverrides
}

export function AppBreadcrumbs({ labelOverrides }: AppBreadcrumbsProps) {
  const pathname = usePathname()
  const breadcrumbs = resolveAppBreadcrumbs(pathname, labelOverrides)

  if (breadcrumbs.length === 0) return null

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {breadcrumbs.map((breadcrumb, index) => {
          const isCurrent = index === breadcrumbs.length - 1

          return (
            <Fragment key={breadcrumb.href}>
              <BreadcrumbItem>
                {isCurrent ? (
                  <BreadcrumbPage>{breadcrumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link href={breadcrumb.href} />}>
                    {breadcrumb.label}
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!isCurrent ? <BreadcrumbSeparator /> : null}
            </Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
