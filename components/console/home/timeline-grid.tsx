"use client"

import { useState } from "react"
import Link from "next/link"
import { ChevronDown, ChevronUp, Clock3 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { TIMELINE_KIND_CONFIG } from "@/lib/constants/timeline"
import type { TimelineEntry } from "@/lib/api/timeline"
import { cn } from "@/lib/utils"

type ActivityBlock = {
  entries: TimelineEntry[]
  hour: number
}

const collapsedEntryCount = 3

function formatTime(minutes: number) {
  const hour = Math.floor(minutes / 60)
  const minute = minutes % 60

  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
}

function EventCard({ entry }: { entry: TimelineEntry }) {
  const style = TIMELINE_KIND_CONFIG[entry.kind]
  const Icon = style.icon
  const timeLabel = entry.endMinutes
    ? `${formatTime(entry.startMinutes)}–${formatTime(entry.endMinutes)}`
    : formatTime(entry.startMinutes)

  return (
    <article
      className={cn(
        "grid min-h-12 shrink-0 grid-cols-[1.5rem_minmax(0,1fr)] items-center gap-2 rounded-md border border-border/20 border-l-4 px-2.5 py-2 text-card-foreground",
        entry.href && "transition-colors hover:bg-muted/70",
        style.className
      )}
    >
      <span
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-md",
          style.iconClassName
        )}
      >
        <Icon className="size-3.5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        {entry.href ? (
          <Link href={entry.href} className="block min-w-0 focus-visible:outline-none">
            <h3 className="truncate text-xs leading-4 font-semibold">{entry.title}</h3>
            <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[10px] leading-3 text-muted-foreground">
              <time className="shrink-0">{timeLabel}</time>
              {entry.detail ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{entry.detail}</span>
                </>
              ) : null}
            </div>
          </Link>
        ) : (
          <>
            <h3 className="truncate text-xs leading-4 font-semibold">{entry.title}</h3>
            <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[10px] leading-3 text-muted-foreground">
              <time className="shrink-0">{timeLabel}</time>
              {entry.detail ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{entry.detail}</span>
                </>
              ) : null}
            </div>
          </>
        )}
      </div>
    </article>
  )
}

function HourRow({
  block,
  expanded,
  onToggle,
}: {
  block: ActivityBlock
  expanded: boolean
  onToggle: () => void
}) {
  const canCollapse = block.entries.length > collapsedEntryCount
  const visibleEntries =
    canCollapse && !expanded ? block.entries.slice(0, collapsedEntryCount) : block.entries
  const hiddenCount = block.entries.length - visibleEntries.length

  return (
    <div className="flex min-w-0 gap-2">
      <time className="w-12 text-left text-sm leading-none font-medium text-muted-foreground">
        {String(block.hour).padStart(2, "0")}:00
      </time>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {visibleEntries.map((entry) => (
          <EventCard key={entry.id} entry={entry} />
        ))}

        {canCollapse ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="self-end bg-muted/70 px-2.5 text-xs text-muted-foreground shadow-none"
            onClick={onToggle}
            aria-expanded={expanded}
          >
            {expanded ? (
              <>
                收起
                <ChevronUp aria-hidden="true" />
              </>
            ) : (
              <>
                还有 {hiddenCount} 条
                <ChevronDown aria-hidden="true" />
              </>
            )}
          </Button>
        ) : null}
      </div>
    </div>
  )
}

export function TimelineGrid({ entries }: { entries: TimelineEntry[] }) {
  const [expandedHours, setExpandedHours] = useState<number[]>([])
  const entriesByHour = new Map<number, TimelineEntry[]>()

  for (const entry of entries) {
    const hour = Math.floor(entry.startMinutes / 60)
    const hourEntries = entriesByHour.get(hour) ?? []
    hourEntries.push(entry)
    entriesByHour.set(hour, hourEntries)
  }

  const activityGroups: ActivityBlock[] = [...entriesByHour.entries()]
    .sort(([firstHour], [secondHour]) => firstHour - secondHour)
    .map(([hour, hourEntries]) => ({
      entries: hourEntries.sort((first, second) => first.startMinutes - second.startMinutes),
      hour,
    }))

  function toggleHour(hour: number) {
    setExpandedHours((current) =>
      current.includes(hour) ? current.filter((item) => item !== hour) : [...current, hour]
    )
  }

  return (
    <section
      aria-label="当天记录时间线"
      className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain pr-1 [scrollbar-gutter:stable]"
    >
      {entries.length === 0 ? (
        <Empty className="h-full min-h-72 border border-dashed border-border bg-muted/20 p-6">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Clock3 />
            </EmptyMedia>
            <EmptyTitle className="text-base">这天还没有真实记录</EmptyTitle>
            <EmptyDescription>之后这里会按时间展示当天发生的事。</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex min-w-0 flex-col gap-3">
          {activityGroups.map((block) => (
            <HourRow
              key={block.hour}
              block={block}
              expanded={expandedHours.includes(block.hour)}
              onToggle={() => toggleHour(block.hour)}
            />
          ))}
        </div>
      )}
    </section>
  )
}
