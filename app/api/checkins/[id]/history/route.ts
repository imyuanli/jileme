import { cookies } from "next/headers"
import { badRequest, fail, ok, unauthorized } from "@/lib/response"
import { getCurrentUser } from "@/lib/server/auth"
import { getCheckinHistory, isCheckinDateKey } from "@/lib/server/checkins"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()
    const { id } = await params
    if (!id) return badRequest()
    const search = new URL(request.url).searchParams
    const from = search.get("from")
    const to = search.get("to")
    if (
      (from && !isCheckinDateKey(from)) ||
      (to && !isCheckinDateKey(to)) ||
      (from && to && from > to)
    )
      return badRequest("历史日期不正确")
    return ok(await getCheckinHistory(createClient(await cookies()), user.id, id, from, to))
  } catch {
    return fail(undefined, "读取打卡历史失败，请稍后再试")
  }
}
