"use client"

import useSWR from "swr"

import { fetcher } from "@/lib/request"
import type { CurrentUser } from "@/types/user"

const currentUserKey = "/api/me"

export function useUser() {
  const query = useSWR<CurrentUser>(currentUserKey, fetcher.get)

  return {
    user: query.data,
    error: query.error,
    isLoading: query.isLoading,
    refreshUser: query.mutate,
    clearUser: () => query.mutate(undefined, { revalidate: false }),
  }
}
