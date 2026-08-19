import {
  BarChart3,
  BookOpenText,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Heart,
  Home,
  Layers3,
  NotebookPen,
  StickyNote,
  Target,
} from "lucide-react"

export const CONSOLE_NAVIGATION = [
  { href: "/console", label: "首页", icon: Home },
  { href: "/console/modules", label: "模块", icon: Layers3 },
  { href: "/console/insights", label: "洞察", icon: BarChart3 },
]

export const RECORD_MODULES = [
  {
    name: "记账",
    href: "/accounting",
    status: "可进入",
    summary: "记录收入、支出、预算和账本",
    icon: CircleDollarSign,
    active: true,
  },
  {
    name: "日记",
    href: "/diary",
    status: "待开放",
    summary: "承接每日心情和事件",
    icon: BookOpenText,
    active: false,
  },
  {
    name: "心情",
    href: "/mood",
    status: "待开放",
    summary: "标记今天的状态",
    icon: Heart,
    active: false,
  },
  {
    name: "随笔",
    href: "/essay",
    status: "待开放",
    summary: "收纳碎片想法",
    icon: NotebookPen,
    active: false,
  },
  {
    name: "打卡",
    href: "/habit",
    status: "待开放",
    summary: "追踪习惯完成情况",
    icon: CheckCircle2,
    active: false,
  },
  {
    name: "日程",
    href: "/schedule",
    status: "待开放",
    summary: "安排待办和提醒",
    icon: CalendarDays,
    active: false,
  },
  {
    name: "目标",
    href: "/goals",
    status: "待开放",
    summary: "推进长期计划",
    icon: Target,
    active: false,
  },
  {
    name: "笔记",
    href: "/notes",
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
  { name: "日记", href: "/diary", icon: BookOpenText, active: false },
  { name: "心情", href: "/mood", icon: Heart, active: false },
  { name: "随笔", href: "/essay", icon: NotebookPen, active: false },
  { name: "打卡", href: "/habit", icon: CheckCircle2, active: false },
  { name: "日程", href: "/schedule", icon: CalendarDays, active: false },
  { name: "目标", href: "/goals", icon: Target, active: false },
  { name: "笔记", href: "/notes", icon: StickyNote, active: false },
]
