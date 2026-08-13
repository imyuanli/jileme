import { fetcher } from "@/lib/request"

export type TimelineEntryKind = "accounting" | "habit" | "journal" | "mood" | "note" | "schedule"
export type TimelineEntrySource = "accounting" | "habit" | "journal" | "mood" | "note" | "schedule"

export type TimelineEntry = {
  id: string
  source: TimelineEntrySource
  kind: TimelineEntryKind
  dateKey: string
  startMinutes: number
  endMinutes?: number
  title: string
  detail?: string
  href?: string
}

export type TimelineDayData = {
  dateKey: string
  entries: TimelineEntry[]
}

export function getTimelineDay(url: string) {
  return fetcher.get<TimelineDayData>(url)
}
