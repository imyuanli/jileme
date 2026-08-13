"use client"

import { useState } from "react"

import { CalendarControls } from "@/components/workbench/home/calendar-controls"
import { TimelineGrid } from "@/components/workbench/home/timeline-grid"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useTimelineDay } from "@/hooks/use-timeline"

export function HomeTimeline({ todayKey }: { todayKey: string }) {
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey)
  const { data, error, isLoading } = useTimelineDay(selectedDateKey)

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      <Card className="min-h-0 min-w-0 flex-1 shadow-none">
        <CardHeader className="border-b border-border">
          <CalendarControls
            onDateChange={setSelectedDateKey}
            selectedDateKey={selectedDateKey}
            todayKey={todayKey}
          />
        </CardHeader>
        <CardContent className="min-h-0 flex-1 pt-0">
          <div className="flex min-h-0 flex-1 flex-col gap-3">
            <div className="flex shrink-0 items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-foreground">活动记录</h2>
              {data ? (
                <span className="text-xs text-muted-foreground">
                  {data.entries.length} 条真实记录
                </span>
              ) : null}
            </div>

            {error ? (
              <div className="flex min-h-0 flex-1 items-center justify-center rounded-md bg-destructive/10 px-4 text-sm text-destructive">
                {error.message}
              </div>
            ) : isLoading ? (
              <div className="flex min-h-0 flex-1 flex-col gap-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : (
              <TimelineGrid key={selectedDateKey} entries={data?.entries ?? []} />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
