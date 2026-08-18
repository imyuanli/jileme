"use client"

import { useState } from "react"
import { BookOpenTextIcon, CircleAlertIcon } from "lucide-react"
import useSWR from "swr"

import { CalendarControls } from "@/components/console/home/calendar-controls"
import { HomeBlockRenderer } from "@/components/console/home/home-block-renderer"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { fetcher } from "@/lib/request"
import type { HomeBlock, HomeDayData, HomeSlot } from "@/types/home"

function getBlocksBySlot(blocks: HomeBlock[], slot: HomeSlot) {
  return blocks.filter((block) => block.slot === slot)
}

function HomeSection({ title, blocks }: { title: string; blocks: HomeBlock[] }) {
  if (blocks.length === 0) return null

  return (
    <section aria-labelledby={`${blocks[0].slot}-title`}>
      <h2
        id={`${blocks[0].slot}-title`}
        className="border-b border-border pb-2 text-sm font-medium text-muted-foreground"
      >
        {title}
      </h2>
      <div className="divide-y divide-border">
        {blocks.map((block) => (
          <HomeBlockRenderer key={block.id} block={block} />
        ))}
      </div>
    </section>
  )
}

export function HomeDashboard({ todayKey }: { todayKey: string }) {
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey)
  const { data, error, isLoading } = useSWR<HomeDayData>(
    `/api/home/day?date=${selectedDateKey}`,
    fetcher.get
  )
  const isToday = selectedDateKey === todayKey
  const blocks = data?.blocks ?? []
  const focusBlocks = getBlocksBySlot(blocks, "focus")
  const recordBlocks = getBlocksBySlot(blocks, "records")

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      <header className="shrink-0 border-b border-border pb-4">
        <CalendarControls
          onDateChange={setSelectedDateKey}
          selectedDateKey={selectedDateKey}
          todayKey={todayKey}
        />
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-5 pr-1 [scrollbar-gutter:stable]">
        {error ? (
          <Empty className="h-full min-h-72">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CircleAlertIcon />
              </EmptyMedia>
              <EmptyTitle>首页暂时无法读取</EmptyTitle>
              <EmptyDescription>{error.message}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : isLoading ? (
          <div className="flex flex-col gap-5">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-44 w-full" />
          </div>
        ) : blocks.length === 0 ? (
          <Empty className="h-full min-h-72">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <BookOpenTextIcon />
              </EmptyMedia>
              <EmptyTitle>这一天还没有记录</EmptyTitle>
              <EmptyDescription>留下的账目、心情和日记会出现在这里。</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
            <HomeSection title={isToday ? "今日焦点" : "当天焦点"} blocks={focusBlocks} />
            <HomeSection title={isToday ? "今日记录" : "当天记录"} blocks={recordBlocks} />
          </div>
        )}
      </div>
    </div>
  )
}
