import { cookies } from "next/headers"
import { badRequest, fail, notFound, ok, unauthorized } from "@/lib/response"
import { deleteCheckin, updateCheckin, validateCheckinInput } from "@/lib/server/checkins"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type { CreateCheckinRequest } from "@/types/checkins"

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()
    const { id } = await params
    const input = (await request.json()) as Partial<CreateCheckinRequest>
    const validationError = validateCheckinInput(input)
    if (validationError) return badRequest(validationError)
    return ok(
      await updateCheckin(
        createClient(await cookies()),
        user.id,
        id,
        input as CreateCheckinRequest
      ),
      "已更新"
    )
  } catch (error) {
    if (error instanceof Error && error.message === "已有记录后不能修改单位")
      return badRequest(error.message)
    return fail(undefined, "更新打卡失败，请稍后再试")
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()
    const { id } = await params
    if (!id) return badRequest()
    await deleteCheckin(createClient(await cookies()), user.id, id)
    return ok(null, "已删除")
  } catch (error) {
    if (error instanceof Error && error.message.includes("不存在")) return notFound("打卡不存在")
    return fail(undefined, "删除打卡失败，请稍后再试")
  }
}
