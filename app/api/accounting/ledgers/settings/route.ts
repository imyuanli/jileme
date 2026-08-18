import { cookies } from "next/headers"

import { badRequest, ok, unauthorized } from "@/lib/response"
import { accountingLedgerRouteError, UUID_PATTERN } from "@/lib/server/accounting-ledger-route"
import { getAccountingLedgerSettings } from "@/lib/server/accounting-ledgers"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const ledgerId = new URL(request.url).searchParams.get("ledgerId") ?? ""
    if (!UUID_PATTERN.test(ledgerId)) return badRequest("账本编号不正确")

    return ok(await getAccountingLedgerSettings(createClient(await cookies()), user.id, ledgerId))
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
