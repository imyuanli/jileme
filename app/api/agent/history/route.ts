import { cookies } from "next/headers"

import { badRequest, fail, ok, unauthorized } from "@/lib/response"
import { listAgentMessages } from "@/lib/server/agent/history"
import { assertAgentEnabled } from "@/lib/server/agent/model"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  try {
    assertAgentEnabled()
    const supabase = createClient(await cookies())
    const user = await getCurrentUser(supabase)
    if (!user) return unauthorized()

    const cursor = new URL(request.url).searchParams.get("before")
    const beforePosition = cursor === null ? undefined : Number(cursor)
    if (
      beforePosition !== undefined &&
      (!Number.isSafeInteger(beforePosition) || beforePosition < 1)
    ) {
      return badRequest("聊天游标不正确")
    }

    return ok(await listAgentMessages(supabase, user.id, beforePosition, 40))
  } catch {
    return fail(undefined, "读取聊天记录失败，请稍后再试")
  }
}
