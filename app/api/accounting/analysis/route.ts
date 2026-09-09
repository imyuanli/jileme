import { cookies } from "next/headers"

import { badRequest, ok, unauthorized } from "@/lib/response"
import { getAccountingAnalysis } from "@/lib/server/accounting-analysis"
import {
  accountingLedgerRouteError,
  isValidMonth,
  readLedgerIds,
} from "@/lib/server/accounting-ledger-route"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const searchParams = new URL(request.url).searchParams
    const month = searchParams.get("month") ?? ""
    const ledgers = searchParams.get("ledgers")
    const unassigned = searchParams.get("unassigned")
    const ledgerIds = readLedgerIds(ledgers ? ledgers.split(",").filter(Boolean) : [])

    if (!isValidMonth(month)) return badRequest("月份格式不正确")
    if (!ledgerIds) return badRequest("账本范围不正确")
    if (unassigned !== null && unassigned !== "1") return badRequest("未分配账本参数不正确")

    return ok(
      await getAccountingAnalysis(createClient(await cookies()), user.id, {
        month,
        ledgerIds,
        includeUnassigned: unassigned === "1",
      })
    )
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
