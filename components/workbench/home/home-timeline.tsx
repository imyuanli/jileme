"use client"

import { useState } from "react"

import { CalendarControls } from "@/components/workbench/home/calendar-controls"
import { type TimelineEntry, TimelineGrid } from "@/components/workbench/home/timeline-grid"

export function HomeTimeline({ todayKey }: { todayKey: string }) {
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey)
  const timelineEntries: TimelineEntry[] = [
    {
      id: "breakfast-expense",
      dateKey: todayKey,
      kind: "accounting",
      startMinutes: 8 * 60 + 20,
      title: "早餐支出",
      detail: "¥18.00 · 餐饮 · 微信支付",
    },
    {
      id: "water-check-in",
      dateKey: todayKey,
      kind: "habit",
      startMinutes: 9 * 60 + 10,
      title: "完成「喝水」打卡",
      detail: "连续第 6 天",
    },
    {
      id: "team-lunch",
      dateKey: todayKey,
      kind: "schedule",
      startMinutes: 12 * 60,
      endMinutes: 13 * 60 + 40,
      title: "和产品团队吃午饭",
      detail: "梧桐里 · 讨论下一版记录入口",
    },
    {
      id: "lunch-note",
      dateKey: todayKey,
      kind: "note",
      startMinutes: 12 * 60 + 15,
      title: "记下午面板的想法",
      detail: "把高频记录放在更顺手的位置",
    },
    {
      id: "lunch-mood",
      dateKey: todayKey,
      kind: "mood",
      startMinutes: 12 * 60 + 25,
      title: "记录午间心情",
      detail: "轻松 · 很有食欲",
    },
    {
      id: "lunch-expense",
      dateKey: todayKey,
      kind: "accounting",
      startMinutes: 12 * 60 + 35,
      title: "午餐支出",
      detail: "¥38.00 · 餐饮",
    },
    {
      id: "lunch-check-in",
      dateKey: todayKey,
      kind: "habit",
      startMinutes: 12 * 60 + 50,
      title: "完成「饭后散步」打卡",
      detail: "连续第 4 天",
    },
    {
      id: "afternoon-note",
      dateKey: todayKey,
      kind: "note",
      startMinutes: 14 * 60 + 30,
      title: "写了一条随笔",
      detail: "重新整理首页时间线的产品想法",
    },
    {
      id: "afternoon-mood",
      dateKey: todayKey,
      kind: "mood",
      startMinutes: 16 * 60 + 5,
      title: "记录下午的心情",
      detail: "平静 · 有一点期待",
    },
    {
      id: "evening-diary",
      dateKey: todayKey,
      kind: "journal",
      startMinutes: 21 * 60 + 45,
      title: "写下今天的日记",
      detail: "今天完成了首页结构的重新整理",
    },
  ]
  const selectedEntries = timelineEntries.filter((entry) => entry.dateKey === selectedDateKey)

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col gap-3 lg:px-10 lg:py-8 xl:px-12">
      <CalendarControls
        onDateChange={setSelectedDateKey}
        selectedDateKey={selectedDateKey}
        todayKey={todayKey}
      />
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <h2 className="shrink-0 text-sm font-semibold text-foreground">活动记录</h2>
        <TimelineGrid key={selectedDateKey} entries={selectedEntries} />
      </div>
    </div>
  )
}
