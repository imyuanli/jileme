import { cookies } from "next/headers"

import { badRequest, ok, unauthorized } from "@/lib/response"
import {
  accountingLedgerRouteError,
  isValidMonth,
  UUID_PATTERN,
} from "@/lib/server/accounting-ledger-route"
import { getAccountingLedgerDetail } from "@/lib/server/accounting-ledgers"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const searchParams = new URL(request.url).searchParams
    const ledgerId = searchParams.get("ledgerId") ?? ""
    const month = searchParams.get("month") ?? ""
    if (!UUID_PATTERN.test(ledgerId)) return badRequest("账本编号不正确")
    if (!isValidMonth(month)) return badRequest("月份格式不正确")

    return ok(
      await getAccountingLedgerDetail(createClient(await cookies()), user.id, ledgerId, month)
    )
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
