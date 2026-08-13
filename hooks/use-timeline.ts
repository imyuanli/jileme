"use client"

import useSWR from "swr"

import { getTimelineDay } from "@/lib/api/timeline"

export function useTimelineDay(dateKey: string) {
  return useSWR(`/api/timeline?date=${dateKey}`, getTimelineDay)
}
