"use client"

import useSWR from "swr"

import { getCurrentUser } from "@/lib/api/user"

const currentUserKey = "/api/me"

export function useUser() {
  const query = useSWR(currentUserKey, getCurrentUser)

  return {
    user: query.data,
    error: query.error,
    isLoading: query.isLoading,
    refreshUser: query.mutate,
    clearUser: () => query.mutate(undefined, { revalidate: false }),
  }
}
