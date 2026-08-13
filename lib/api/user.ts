import { fetcher } from "@/lib/request"

export type CurrentUser = {
  id: string
  email: string
}

export function getCurrentUser() {
  return fetcher.get<CurrentUser>("/api/me")
}
