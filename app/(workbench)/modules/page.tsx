import Link from "next/link"
import {
  BookOpenText,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Heart,
  NotebookPen,
  StickyNote,
  Target,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

const modules = [
  {
    name: "记账",
    href: "/accounting",
    status: "可进入",
    summary: "本月支出 ¥1,628，剩余 ¥2,372",
    icon: CircleDollarSign,
    active: true,
  },
  {
    name: "日记",
    href: "#",
    status: "待开放",
    summary: "今天还没写",
    icon: BookOpenText,
    active: false,
  },
  {
    name: "心情",
    href: "#",
    status: "待开放",
    summary: "今日心情未记录",
    icon: Heart,
    active: false,
  },
  {
    name: "随笔",
    href: "#",
    status: "待开放",
    summary: "今天 0 条随笔",
    icon: NotebookPen,
    active: false,
  },
  {
    name: "打卡",
    href: "#",
    status: "待开放",
    summary: "2 项完成，1 项未完成",
    icon: CheckCircle2,
    active: false,
  },
  {
    name: "日程",
    href: "#",
    status: "待开放",
    summary: "今天还有 2 项",
    icon: CalendarDays,
    active: false,
  },
  {
    name: "目标",
    href: "#",
    status: "待开放",
    summary: "长期目标进度 12%",
    icon: Target,
    active: false,
  },
  {
    name: "笔记",
    href: "#",
    status: "待开放",
    summary: "碎片记录 0 条",
    icon: StickyNote,
    active: false,
  },
]

export default function ModulesPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <header className="flex items-end justify-between gap-4 px-1 pt-1">
        <div className="flex flex-col gap-0.5">
          <p className="text-xs text-muted-foreground">全部记录</p>
          <h1 className="text-2xl font-semibold">模块</h1>
        </div>
        <Badge variant="secondary">{modules.length} 个记录空间</Badge>
      </header>

      <section
        aria-label="记录模块"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4"
      >
        {modules.map((module) => {
          const Icon = module.icon
          const content = (
            <Card
              size="sm"
              className={cn(
                "min-h-36 justify-between shadow-none transition-colors",
                module.active ? "hover:bg-muted/30" : "opacity-70"
              )}
            >
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-foreground">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <Badge variant={module.active ? "default" : "outline"}>{module.status}</Badge>
                </div>
                <CardTitle className="mt-3 text-base">{module.name}</CardTitle>
                <CardDescription className="line-clamp-2 min-h-10 text-xs leading-5">
                  {module.summary}
                </CardDescription>
              </CardHeader>
            </Card>
          )

          return module.active ? (
            <Link
              key={module.name}
              href={module.href}
              className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {content}
            </Link>
          ) : (
            <div key={module.name}>{content}</div>
          )
        })}
      </section>
    </div>
  )
}
