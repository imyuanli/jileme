"use client"

import useSWR from "swr"

import { getHomeDay } from "@/lib/api/home"

export function useHomeDay(dateKey: string) {
  return useSWR(`/api/home?date=${dateKey}`, getHomeDay)
}
