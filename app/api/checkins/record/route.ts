import { cookies } from "next/headers"
import { badRequest, fail, ok, unauthorized } from "@/lib/response"
import { isCheckinDateKey, recordCheckin } from "@/lib/server/checkins"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type { RecordCheckinRequest } from "@/types/checkins"

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()
    const input = (await request.json()) as Partial<RecordCheckinRequest>
    if (
      typeof input.itemId !== "string" ||
      typeof input.occurredOn !== "string" ||
      !isCheckinDateKey(input.occurredOn)
    )
      return badRequest("记录参数不正确")
    return ok(
      await recordCheckin(
        createClient(await cookies()),
        user.id,
        input.itemId,
        input.occurredOn,
        input.clientEventId
      )
    )
  } catch (error) {
    if (error instanceof Error && error.message === "不能在打卡开始前记录")
      return badRequest(error.message)
    return fail(undefined, "记录打卡失败，请稍后再试")
  }
}
