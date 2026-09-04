import { cookies } from "next/headers"
import { badRequest, fail, ok, unauthorized } from "@/lib/response"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()
    const { id } = await params
    const input = (await request.json()) as { checkinIds?: string[] }
    if (!id || !Array.isArray(input.checkinIds)) return badRequest("关联参数不正确")
    const client = createClient(await cookies())
    const { data: owned, error: ownedError } = await client
      .from("checkin_items")
      .select("id")
      .eq("user_id", user.id)
      .in("id", input.checkinIds)
    if (ownedError) throw ownedError
    if ((owned ?? []).length !== new Set(input.checkinIds).size) return badRequest("包含无效打卡")
    const { error: deleteError } = await client
      .from("goal_checkins")
      .delete()
      .eq("goal_id", id)
      .eq("user_id", user.id)
    if (deleteError) throw deleteError
    if (input.checkinIds.length) {
      const { error } = await client.from("goal_checkins").insert(
        [...new Set(input.checkinIds)].map((checkinId) => ({
          goal_id: id,
          checkin_id: checkinId,
          user_id: user.id,
        }))
      )
      if (error) throw error
    }
    return ok(null, "关联已更新")
  } catch {
    return fail(undefined, "更新关联失败，请稍后再试")
  }
}
