import { cookies } from "next/headers"
import { badRequest, fail, ok, unauthorized } from "@/lib/response"
import { getCurrentUser } from "@/lib/server/auth"
import { getGoalHistory } from "@/lib/server/goals"
import { createClient } from "@/lib/supabase/server"

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()
    const { id } = await params
    if (!id) return badRequest()
    return ok(await getGoalHistory(createClient(await cookies()), user.id, id))
  } catch {
    return fail(undefined, "读取目标历史失败，请稍后再试")
  }
}
