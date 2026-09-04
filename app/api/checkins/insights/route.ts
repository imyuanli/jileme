import { cookies } from "next/headers"
import { badRequest, fail, ok, unauthorized } from "@/lib/response"
import { getCurrentUser } from "@/lib/server/auth"
import { getCheckinInsights, isCheckinDateKey } from "@/lib/server/checkins"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()
    const search = new URL(request.url).searchParams
    const from = search.get("from") ?? ""
    const to = search.get("to") ?? ""
    const asOf = search.get("asOf") ?? new Date().toISOString().slice(0, 10)
    if (!isCheckinDateKey(from) || !isCheckinDateKey(to) || !isCheckinDateKey(asOf) || from > to)
      return badRequest("统计日期不正确")
    return ok(await getCheckinInsights(createClient(await cookies()), user.id, from, to, asOf))
  } catch {
    return fail(undefined, "读取打卡统计失败，请稍后再试")
  }
}
