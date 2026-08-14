import { PieChart, Plus, Settings2, WalletCards } from "lucide-react"

export const ACCOUNTING_NAVIGATION = [
  { label: "概览", href: "/accounting", icon: WalletCards, active: true },
  {
    label: "快速记账",
    href: "/accounting",
    icon: Plus,
    active: true,
    action: "openAccountingEntry",
  },
  { label: "统计", href: "/accounting/statistics", icon: PieChart, active: true },
  { label: "设置", href: "/accounting/setting", icon: Settings2, active: true },
]
