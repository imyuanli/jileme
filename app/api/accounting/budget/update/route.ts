import { cookies } from "next/headers"

import { badRequest, fail, ok, unauthorized } from "@/lib/response"
import { setAccountingBudget } from "@/lib/server/accounting"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type {
  AccountingPeriod,
  UpdateAccountingBudgetRequest,
  UpdateAccountingBudgetResponse,
} from "@/types/accounting"

function isPeriod(value: unknown): value is AccountingPeriod {
  return value === "day" || value === "week" || value === "month"
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<UpdateAccountingBudgetRequest>
    if (!isPeriod(payload.period)) return badRequest("预算周期不正确")
    if (
      !Number.isSafeInteger(payload.amountCents) ||
      Number(payload.amountCents) <= 0 ||
      Number(payload.amountCents) >= 100000000000
    ) {
      return badRequest("请输入正确的预算")
    }

    const result = {
      period: payload.period,
      amountCents: Number(payload.amountCents),
    } satisfies UpdateAccountingBudgetResponse
    await setAccountingBudget(createClient(await cookies()), user.id, result)
    return ok(result, "预算已保存")
  } catch (error) {
    if (error instanceof SyntaxError) return badRequest("请求内容不正确")
    return fail(error)
  }
}
