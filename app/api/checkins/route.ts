import { cookies } from "next/headers"
import { badRequest, created, fail, ok, unauthorized } from "@/lib/response"
import {
  createCheckin,
  isCheckinDateKey,
  listCheckins,
  validateCheckinInput,
} from "@/lib/server/checkins"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type { CreateCheckinRequest } from "@/types/checkins"

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()
    const dateKey =
      new URL(request.url).searchParams.get("date") ?? new Date().toISOString().slice(0, 10)
    if (!isCheckinDateKey(dateKey)) return badRequest("日期格式不正确")
    return ok(await listCheckins(createClient(await cookies()), user.id, dateKey))
  } catch {
    return fail(undefined, "读取打卡失败，请稍后再试")
  }
}
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()
    const input = (await request.json()) as Partial<CreateCheckinRequest>
    const validationError = validateCheckinInput(input)
    if (validationError) return badRequest(validationError)
    return created(
      await createCheckin(createClient(await cookies()), user.id, input as CreateCheckinRequest)
    )
  } catch {
    return fail(undefined, "保存打卡失败，请稍后再试")
  }
}
