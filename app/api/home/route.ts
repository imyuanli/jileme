import { cookies } from "next/headers"

import { isDateKey } from "@/lib/date-key"
import { badRequest, fail, ok, unauthorized } from "@/lib/response"
import { getCurrentUser } from "@/lib/server/auth"
import { getHomeDay } from "@/lib/server/home"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const dateKey = new URL(request.url).searchParams.get("date") ?? ""
    if (!isDateKey(dateKey)) return badRequest("日期格式不正确")

    const supabase = createClient(await cookies())
    return ok(await getHomeDay(supabase, user.id, dateKey))
  } catch {
    return fail(undefined, "读取首页失败，请稍后再试")
  }
}
