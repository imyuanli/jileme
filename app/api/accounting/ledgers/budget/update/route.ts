import { cookies } from "next/headers"

import { badRequest, ok, unauthorized } from "@/lib/response"
import { accountingLedgerRouteError, UUID_PATTERN } from "@/lib/server/accounting-ledger-route"
import { setAccountingLedgerBudget } from "@/lib/server/accounting-ledgers"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type { AccountingPeriod } from "@/types/accounting"
import type {
  UpdateLedgerBudgetRequest,
  UpdateLedgerBudgetResponse,
} from "@/types/accounting-ledgers"

function isPeriod(value: unknown): value is AccountingPeriod {
  return value === "day" || value === "week" || value === "month"
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<UpdateLedgerBudgetRequest>
    const ledgerId = typeof payload.ledgerId === "string" ? payload.ledgerId : ""
    if (!UUID_PATTERN.test(ledgerId)) return badRequest("账本编号不正确")
    if (!isPeriod(payload.period)) return badRequest("预算周期不正确")
    if (
      !Number.isSafeInteger(payload.amountCents) ||
      Number(payload.amountCents) <= 0 ||
      Number(payload.amountCents) >= 100000000000
    ) {
      return badRequest("请输入正确的预算")
    }

    const result = {
      ledgerId,
      period: payload.period,
      amountCents: Number(payload.amountCents),
    } satisfies UpdateLedgerBudgetResponse
    await setAccountingLedgerBudget(createClient(await cookies()), user.id, ledgerId, result)
    return ok(result, "账本预算已保存")
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
