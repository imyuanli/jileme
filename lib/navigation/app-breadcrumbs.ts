import { ACCOUNTING_ROUTES } from "@/lib/constants/accounting-navigation"

export type BreadcrumbLabelOverrides = Readonly<Record<string, string | undefined>>

export type AppBreadcrumb = {
  label: string
  href: string
}

type BreadcrumbRouteNode = {
  label: string
  breadcrumbRoot?: boolean
  dynamicLabelKey?: string
  children?: Readonly<Record<string, BreadcrumbRouteNode>>
  dynamicChild?: BreadcrumbRouteNode
}

const APP_BREADCRUMB_ROUTES: Readonly<Record<string, BreadcrumbRouteNode>> = {
  [ACCOUNTING_ROUTES.details.segment]: {
    label: ACCOUNTING_ROUTES.details.label,
    children: {
      [ACCOUNTING_ROUTES.ledgers.segment]: {
        label: ACCOUNTING_ROUTES.ledgers.label,
        breadcrumbRoot: true,
        dynamicChild: {
          label: "当前账本",
          dynamicLabelKey: "ledgerId",
          children: {
            settings: {
              label: "设置",
            },
          },
        },
      },
    },
  },
}

export function resolveAppBreadcrumbs(
  pathname: string,
  labelOverrides: BreadcrumbLabelOverrides = {}
): AppBreadcrumb[] {
  const segments = pathname.split("/").filter(Boolean)
  let children = APP_BREADCRUMB_ROUTES
  let dynamicChild: BreadcrumbRouteNode | undefined
  let href = ""
  let breadcrumbs: AppBreadcrumb[] = []

  for (const segment of segments) {
    const route = children[segment] ?? dynamicChild

    if (!route) break

    href += `/${segment}`

    if (route.breadcrumbRoot) breadcrumbs = []

    const override = route.dynamicLabelKey
      ? labelOverrides[route.dynamicLabelKey]?.trim()
      : undefined

    breadcrumbs.push({
      label: override || route.label,
      href,
    })

    children = route.children ?? {}
    dynamicChild = route.dynamicChild
  }

  return breadcrumbs
}
