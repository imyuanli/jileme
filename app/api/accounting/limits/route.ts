import { cookies } from "next/headers"

import type { AccountingPeriod, SetAccountingLimitInput } from "@/lib/api/accounting"
import { badRequest, fail, ok, unauthorized } from "@/lib/response"
import { removeAccountingLimit, setAccountingLimit } from "@/lib/server/accounting"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"

function isPeriod(value: unknown): value is AccountingPeriod {
  return value === "day" || value === "week" || value === "month"
}

function isDateKey(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
}

export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<SetAccountingLimitInput>
    if (!isPeriod(payload.period) || !isDateKey(payload.periodStart)) {
      return badRequest("额度周期不正确")
    }

    if (
      !Number.isSafeInteger(payload.amountCents) ||
      Number(payload.amountCents) <= 0 ||
      Number(payload.amountCents) >= 100000000000
    ) {
      return badRequest("请输入正确的额度")
    }

    const supabase = createClient(await cookies())
    await setAccountingLimit(supabase, user.id, {
      period: payload.period,
      periodStart: payload.periodStart,
      amountCents: Number(payload.amountCents),
    })

    return ok(null, "额度已保存")
  } catch (error) {
    if (error instanceof SyntaxError) return badRequest("请求内容不正确")
    return fail(error)
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const params = new URL(request.url).searchParams
    const period = params.get("period")
    const periodStart = params.get("periodStart")
    if (!isPeriod(period) || !isDateKey(periodStart)) {
      return badRequest("额度周期不正确")
    }

    const supabase = createClient(await cookies())
    await removeAccountingLimit(supabase, user.id, period, periodStart)
    return ok(null, "额度已删除")
  } catch (error) {
    return fail(error)
  }
}
