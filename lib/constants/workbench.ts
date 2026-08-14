import {
  BarChart3,
  BookOpenText,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  Heart,
  Home,
  Layers3,
  NotebookPen,
  PieChart,
  Plus,
  ReceiptText,
  Settings2,
  StickyNote,
  Target,
  Tags,
  WalletCards,
} from "lucide-react"

export const WORKBENCH_NAVIGATION = [
  { href: "/home", label: "首页", icon: Home },
  { href: "/modules", label: "模块", icon: Layers3 },
  { href: "/insights", label: "洞察", icon: BarChart3 },
]

export const RECORD_MODULES = [
  {
    name: "记账",
    href: "/accounting",
    status: "可进入",
    summary: "记录收入、支出、额度和账本",
    icon: CircleDollarSign,
    active: true,
  },
  {
    name: "日记",
    href: "#",
    status: "待开放",
    summary: "承接每日心情和事件",
    icon: BookOpenText,
    active: false,
  },
  {
    name: "心情",
    href: "#",
    status: "待开放",
    summary: "标记今天的状态",
    icon: Heart,
    active: false,
  },
  {
    name: "随笔",
    href: "#",
    status: "待开放",
    summary: "收纳碎片想法",
    icon: NotebookPen,
    active: false,
  },
  {
    name: "打卡",
    href: "#",
    status: "待开放",
    summary: "追踪习惯完成情况",
    icon: CheckCircle2,
    active: false,
  },
  {
    name: "日程",
    href: "#",
    status: "待开放",
    summary: "安排待办和提醒",
    icon: CalendarDays,
    active: false,
  },
  {
    name: "目标",
    href: "#",
    status: "待开放",
    summary: "推进长期计划",
    icon: Target,
    active: false,
  },
  {
    name: "笔记",
    href: "#",
    status: "待开放",
    summary: "保存资料或片段",
    icon: StickyNote,
    active: false,
  },
]

export const QUICK_RECORD_ACTIONS = [
  {
    name: "记账",
    href: "/accounting",
    icon: CircleDollarSign,
    active: true,
    action: "openAccountingEntry",
  },
  { name: "日记", href: "#", icon: BookOpenText, active: false },
  { name: "心情", href: "#", icon: Heart, active: false },
  { name: "随笔", href: "#", icon: NotebookPen, active: false },
  { name: "打卡", href: "#", icon: CheckCircle2, active: false },
  { name: "日程", href: "#", icon: CalendarDays, active: false },
  { name: "目标", href: "#", icon: Target, active: false },
  { name: "笔记", href: "#", icon: StickyNote, active: false },
]

export const ACCOUNTING_NAVIGATION = [
  { label: "概览", href: "/accounting", icon: WalletCards, active: true },
  {
    label: "快速记账",
    href: "/accounting",
    icon: Plus,
    active: true,
    action: "openAccountingEntry",
  },
  { label: "账本", href: "/accounting#ledger", icon: ReceiptText, active: true },
  { label: "预算", href: "/accounting#budget", icon: ClipboardList, active: true },
  { label: "统计", href: "#", icon: PieChart, active: false },
  { label: "分类", href: "#", icon: Tags, active: false },
  { label: "设置", href: "#", icon: Settings2, active: false },
]

export const ACCOUNTING_MOBILE_NAVIGATION = ACCOUNTING_NAVIGATION.filter((item) =>
  ["概览", "快速记账", "账本", "预算"].includes(item.label)
)
