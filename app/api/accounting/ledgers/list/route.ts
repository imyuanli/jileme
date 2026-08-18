import { cookies } from "next/headers"

import { badRequest, ok, unauthorized } from "@/lib/response"
import { accountingLedgerRouteError, isValidMonth } from "@/lib/server/accounting-ledger-route"
import { getAccountingLedgers } from "@/lib/server/accounting-ledgers"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const month = new URL(request.url).searchParams.get("month") ?? ""
    if (!isValidMonth(month)) return badRequest("月份格式不正确")

    return ok(await getAccountingLedgers(createClient(await cookies()), user.id, month))
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
