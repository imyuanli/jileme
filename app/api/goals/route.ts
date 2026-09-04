import { cookies } from "next/headers"
import { badRequest, created, fail, ok, unauthorized } from "@/lib/response"
import { getCurrentUser } from "@/lib/server/auth"
import { createGoal, listGoals, validateGoal } from "@/lib/server/goals"
import { createClient } from "@/lib/supabase/server"
import type { SaveGoalRequest } from "@/types/goals"

export async function GET() {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()
    return ok(await listGoals(createClient(await cookies()), user.id))
  } catch {
    return fail(undefined, "读取目标失败，请稍后再试")
  }
}
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()
    const input = (await request.json()) as Partial<SaveGoalRequest>
    const error = validateGoal(input)
    if (error) return badRequest(error)
    return created(
      await createGoal(createClient(await cookies()), user.id, input as SaveGoalRequest)
    )
  } catch {
    return fail(undefined, "保存目标失败，请稍后再试")
  }
}
