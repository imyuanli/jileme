import { cookies } from "next/headers"

import { ok, unauthorized } from "@/lib/response"
import { accountingLedgerRouteError } from "@/lib/server/accounting-ledger-route"
import { getAccountingLedgerOptions } from "@/lib/server/accounting-ledgers"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"

export async function GET() {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()
    return ok(await getAccountingLedgerOptions(createClient(await cookies()), user.id))
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
