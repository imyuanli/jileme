import {
  BarChart3,
  BookOpenText,
  CalendarPlus,
  CheckCircle2,
  CircleDollarSign,
  Heart,
  Home,
  Layers3,
  NotebookPen,
  Plus,
  StickyNote,
  Target,
  UserRound,
} from "lucide-react"

export const WORKBENCH_NAVIGATION = [
  { href: "/home", label: "首页", icon: Home },
  { href: "/modules", label: "模块", icon: Layers3 },
  { href: "/record", label: "记录", icon: Plus, primary: true },
  { href: "/insights", label: "洞察", icon: BarChart3 },
  { href: "/me", label: "我的", icon: UserRound },
]

export const QUICK_RECORD_ACTIONS = [
  { name: "记一笔", href: "/accounting", icon: CircleDollarSign, active: true },
  { name: "写日记", href: "#", icon: BookOpenText, active: false },
  { name: "记心情", href: "#", icon: Heart, active: false },
  { name: "写随笔", href: "#", icon: StickyNote, active: false },
  { name: "打卡", href: "#", icon: CheckCircle2, active: false },
  { name: "加日程", href: "#", icon: CalendarPlus, active: false },
  { name: "目标进展", href: "#", icon: Target, active: false },
  { name: "记笔记", href: "#", icon: NotebookPen, active: false },
]
