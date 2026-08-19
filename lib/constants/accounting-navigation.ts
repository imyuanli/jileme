import { LibraryBig, ListTree } from "lucide-react"

const ACCOUNTING_SEGMENTS = {
  root: "accounting",
  ledgers: "ledgers",
} as const

export const ACCOUNTING_ROUTES = {
  details: {
    segment: ACCOUNTING_SEGMENTS.root,
    label: "明细",
    href: `/${ACCOUNTING_SEGMENTS.root}`,
  },
  ledgers: {
    segment: ACCOUNTING_SEGMENTS.ledgers,
    label: "账本",
    href: `/${ACCOUNTING_SEGMENTS.root}/${ACCOUNTING_SEGMENTS.ledgers}`,
  },
} as const

export const ACCOUNTING_NAVIGATION = [
  { ...ACCOUNTING_ROUTES.details, icon: ListTree },
  { ...ACCOUNTING_ROUTES.ledgers, icon: LibraryBig },
]
