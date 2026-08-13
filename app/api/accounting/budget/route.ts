import { cookies } from "next/headers"

import type { AccountingPeriod, SetAccountingBudgetInput } from "@/lib/api/accounting"
import { badRequest, fail, ok, unauthorized } from "@/lib/response"
import { removeAccountingBudget, setAccountingBudget } from "@/lib/server/accounting"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"

function isPeriod(value: unknown): value is AccountingPeriod {
  return value === "day" || value === "week" || value === "month"
}

export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<SetAccountingBudgetInput>
    if (!isPeriod(payload.period)) return badRequest("预算周期不正确")

    if (
      !Number.isSafeInteger(payload.amountCents) ||
      Number(payload.amountCents) <= 0 ||
      Number(payload.amountCents) >= 100000000000
    ) {
      return badRequest("请输入正确的预算")
    }

    const supabase = createClient(await cookies())
    await setAccountingBudget(supabase, user.id, {
      period: payload.period,
      amountCents: Number(payload.amountCents),
    })

    return ok(null, "预算已保存")
  } catch (error) {
    if (error instanceof SyntaxError) return badRequest("请求内容不正确")
    return fail(error)
  }
}

export async function DELETE() {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const supabase = createClient(await cookies())
    await removeAccountingBudget(supabase, user.id)
    return ok(null, "预算已关闭")
  } catch (error) {
    return fail(error)
  }
}
