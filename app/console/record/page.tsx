import Link from "next/link"
import {
  BookOpenText,
  CalendarPlus,
  CheckCircle2,
  CircleDollarSign,
  Heart,
  NotebookPen,
  StickyNote,
  Target,
} from "lucide-react"

import { cn } from "@/lib/utils"

const actions = [
  {
    name: "记一笔",
    href: "/accounting",
    description: "记录收入或支出",
    icon: CircleDollarSign,
    active: true,
  },
  {
    name: "写日记",
    href: "#",
    description: "补一句今天发生的事",
    icon: BookOpenText,
    active: false,
  },
  { name: "记心情", href: "#", description: "标记今天的状态", icon: Heart, active: false },
  { name: "写随笔", href: "#", description: "收纳一个碎片想法", icon: StickyNote, active: false },
  { name: "打卡", href: "#", description: "完成一个习惯", icon: CheckCircle2, active: false },
  { name: "加日程", href: "#", description: "安排一个提醒", icon: CalendarPlus, active: false },
  { name: "目标进展", href: "#", description: "推进一个目标", icon: Target, active: false },
  { name: "记笔记", href: "#", description: "保存资料或片段", icon: NotebookPen, active: false },
]

export default function RecordPage() {
  return (
    <div className="flex flex-col gap-5 sm:gap-6 lg:gap-8">
      <section className="rounded-[1.75rem] border border-border bg-primary p-5 text-primary-foreground shadow-sm sm:rounded-[2rem] sm:p-7">
        <div className="flex max-w-2xl flex-col gap-3">
          <p className="text-xs font-medium opacity-70">快捷记录</p>
          <h1 className="text-3xl font-semibold leading-[1.05] tracking-[-0.05em] sm:text-5xl">
            现在想记点什么？
          </h1>
          <p className="text-sm leading-6 opacity-75 sm:text-base sm:leading-7">
            当前先开放记账入口。后续日记、心情、打卡、日程都会从这里快速开始。
          </p>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {actions.map((action) => {
          const Icon = action.icon
          const content = (
            <article
              className={cn(
                "flex min-h-36 flex-col justify-between rounded-[1.5rem] border border-border bg-card p-4 shadow-sm transition sm:min-h-40 sm:rounded-[1.75rem]",
                action.active ? "hover:-translate-y-0.5 hover:bg-background" : "opacity-70"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-muted text-foreground">
                  <Icon className="size-5" />
                </span>
                {!action.active ? (
                  <span className="rounded-full bg-muted px-2 py-1 text-[10px] text-muted-foreground">
                    待开放
                  </span>
                ) : null}
              </div>
              <div className="flex flex-col gap-1.5">
                <h2 className="text-lg font-semibold tracking-[-0.03em]">{action.name}</h2>
                <p className="text-xs leading-5 text-muted-foreground">{action.description}</p>
              </div>
            </article>
          )

          return action.active ? (
            <Link key={action.name} href={action.href}>
              {content}
            </Link>
          ) : (
            <div key={action.name}>{content}</div>
          )
        })}
      </section>
    </div>
  )
}
