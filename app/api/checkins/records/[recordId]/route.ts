import { cookies } from "next/headers"
import { badRequest, fail, ok, unauthorized } from "@/lib/response"
import { getCurrentUser } from "@/lib/server/auth"
import { updateCheckinRecord } from "@/lib/server/checkins"
import { createClient } from "@/lib/supabase/server"

export async function POST(
  request: Request,
  { params }: { params: Promise<{ recordId: string }> }
) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()
    const { recordId } = await params
    if (!recordId) return badRequest()
    const input = (await request.json()) as { note?: string; locationLabel?: string }
    await updateCheckinRecord(createClient(await cookies()), user.id, recordId, input)
    return ok(null, "已更新")
  } catch {
    return fail(undefined, "更新记录失败，请稍后再试")
  }
}
