"use client"

import { useState } from "react"
import {
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns"
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

type CalendarMode = "week" | "month"

type CalendarControlsProps = {
  onDateChange: (dateKey: string) => void
  selectedDateKey: string
  todayKey: string
}

const weekLabels = ["一", "二", "三", "四", "五", "六", "日"]

function getCalendarDays(selectedDate: Date, mode: CalendarMode) {
  if (mode === "week") {
    return eachDayOfInterval({
      start: startOfWeek(selectedDate, { weekStartsOn: 1 }),
      end: endOfWeek(selectedDate, { weekStartsOn: 1 }),
    })
  }

  return eachDayOfInterval({
    start: startOfWeek(startOfMonth(selectedDate), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(selectedDate), { weekStartsOn: 1 }),
  })
}

export function CalendarControls({
  onDateChange,
  selectedDateKey,
  todayKey,
}: CalendarControlsProps) {
  const [mode, setMode] = useState<CalendarMode>("week")
  const selectedDate = parseISO(selectedDateKey)
  const calendarDays = getCalendarDays(selectedDate, mode)
  const isToday = selectedDateKey === todayKey
  const dateTitle = `${selectedDate.getMonth() + 1}月${selectedDate.getDate()}日${isToday ? "，今天" : ""}`

  function movePeriod(direction: -1 | 1) {
    const nextDate =
      mode === "week" ? addWeeks(selectedDate, direction) : addMonths(selectedDate, direction)

    onDateChange(format(nextDate, "yyyy-MM-dd"))
  }

  return (
    <section aria-label="日期选择" className="min-w-0">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="hidden text-2xl leading-tight font-semibold lg:block">
            {isToday ? "今天的记录" : "这天的记录"}
          </p>
          <h1 className="text-xl leading-tight font-semibold lg:mt-1 lg:text-lg lg:font-medium lg:text-primary">
            {dateTitle}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {!isToday ? (
            <Button
              variant="outline"
              type="button"
              size="sm"
              onClick={() => onDateChange(todayKey)}
            >
              回到今日
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="bg-muted"
            onClick={() => movePeriod(-1)}
            aria-label={mode === "week" ? "上一周" : "上个月"}
          >
            <ChevronLeft />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="bg-muted"
            onClick={() => movePeriod(1)}
            aria-label={mode === "week" ? "下一周" : "下个月"}
          >
            <ChevronRight />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  className="h-8 px-3 text-xs"
                  aria-label="切换日期视图"
                />
              }
            >
              {mode === "week" ? "周" : "月"}
              <ChevronDown className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-28">
              <DropdownMenuRadioGroup
                value={mode}
                onValueChange={(value) => setMode(value as CalendarMode)}
              >
                <DropdownMenuRadioItem value="week">周视图</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="month">月视图</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {mode === "month" ? (
        <div className="mt-5 grid grid-cols-7 gap-1">
          {weekLabels.map((label) => (
            <span
              key={label}
              className="flex h-6 items-center justify-center text-[10px] text-muted-foreground/70"
            >
              {label}
            </span>
          ))}
        </div>
      ) : null}

      <div className={cn("mt-4 grid grid-cols-7", mode === "week" ? "gap-1.5" : "gap-1")}>
        {calendarDays.map((date, index) => {
          const dateKey = format(date, "yyyy-MM-dd")
          const active = dateKey === selectedDateKey
          const today = dateKey === todayKey
          const outsideMonth = mode === "month" && !isSameMonth(date, selectedDate)

          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => onDateChange(dateKey)}
              aria-label={`${date.getMonth() + 1}月${date.getDate()}日${today ? "，今天" : ""}`}
              aria-pressed={active}
              className={cn(
                "relative flex min-w-0 items-center justify-center text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                mode === "week"
                  ? "min-h-15 flex-col gap-1 rounded-md"
                  : "aspect-square min-h-8 rounded-md",
                active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted",
                outsideMonth && !active && "text-muted-foreground/35"
              )}
            >
              {mode === "week" ? (
                <span className="text-[9px] font-medium text-current/65">{weekLabels[index]}</span>
              ) : null}
              <span className="text-sm leading-none font-semibold">{date.getDate()}</span>
              {mode === "week" ? (
                <span
                  className={cn(
                    "size-1 rounded-full",
                    today ? (active ? "bg-primary-foreground" : "bg-primary") : "bg-transparent"
                  )}
                />
              ) : null}
            </button>
          )
        })}
      </div>
    </section>
  )
}
