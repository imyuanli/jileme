import { cookies } from "next/headers"
import { badRequest, fail, ok, unauthorized } from "@/lib/response"
import { getCurrentUser } from "@/lib/server/auth"
import { updateGoalProgress } from "@/lib/server/goals"
import { createClient } from "@/lib/supabase/server"
import type { UpdateGoalProgressRequest } from "@/types/goals"

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()
    const { id } = await params
    const input = (await request.json()) as Partial<UpdateGoalProgressRequest>
    if (!id || typeof input.value !== "number" || input.value < 0 || !input.recordedOn)
      return badRequest("进度参数不正确")
    await updateGoalProgress(
      createClient(await cookies()),
      user.id,
      id,
      input as UpdateGoalProgressRequest
    )
    return ok(null, "进度已更新")
  } catch {
    return fail(undefined, "更新目标进度失败，请稍后再试")
  }
}
