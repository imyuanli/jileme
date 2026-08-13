import { cookies } from "next/headers"

import { badRequest, fail, ok, unauthorized } from "@/lib/response"
import { getCurrentUser } from "@/lib/server/auth"
import { getTimelineDay } from "@/lib/server/timeline"
import { createClient } from "@/lib/supabase/server"

function isDateKey(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const date = new URL(request.url).searchParams.get("date") ?? ""
    if (!isDateKey(date)) return badRequest("日期格式不正确")

    const supabase = createClient(await cookies())
    return ok(await getTimelineDay(supabase, user.id, date))
  } catch (error) {
    return fail(error)
  }
}
