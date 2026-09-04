import { cookies } from "next/headers"
import { badRequest, fail, ok, unauthorized } from "@/lib/response"
import { getCurrentUser } from "@/lib/server/auth"
import { deleteGoal, updateGoal, validateGoal } from "@/lib/server/goals"
import { createClient } from "@/lib/supabase/server"
import type { SaveGoalRequest } from "@/types/goals"

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()
    const { id } = await params
    const input = (await request.json()) as Partial<SaveGoalRequest>
    const error = validateGoal(input)
    if (!id || error) return badRequest(error ?? "目标参数不正确")
    await updateGoal(createClient(await cookies()), user.id, id, input as SaveGoalRequest)
    return ok(null, "已更新")
  } catch {
    return fail(undefined, "更新目标失败，请稍后再试")
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()
    const { id } = await params
    if (!id) return badRequest("目标参数不正确")
    await deleteGoal(createClient(await cookies()), user.id, id)
    return ok(null, "已删除")
  } catch {
    return fail(undefined, "删除目标失败，请稍后再试")
  }
}
