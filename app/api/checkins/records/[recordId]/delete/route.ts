import { cookies } from "next/headers"
import { badRequest, fail, ok, unauthorized } from "@/lib/response"
import { getCurrentUser } from "@/lib/server/auth"
import { deleteCheckinRecord } from "@/lib/server/checkins"
import { createClient } from "@/lib/supabase/server"

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ recordId: string }> }
) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()
    const { recordId } = await params
    if (!recordId) return badRequest()
    await deleteCheckinRecord(createClient(await cookies()), user.id, recordId)
    return ok(null, "已删除")
  } catch {
    return fail(undefined, "删除记录失败，请稍后再试")
  }
}
