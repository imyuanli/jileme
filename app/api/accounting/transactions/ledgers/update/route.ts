import { cookies } from "next/headers"

import { badRequest, ok, unauthorized } from "@/lib/response"
import { getOwnedAccountingTransaction } from "@/lib/server/accounting"
import {
  accountingLedgerRouteError,
  readLedgerIds,
  UUID_PATTERN,
} from "@/lib/server/accounting-ledger-route"
import { setTransactionLedgers } from "@/lib/server/accounting-ledgers"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type { UpdateTransactionLedgersRequest } from "@/types/accounting-ledgers"

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<UpdateTransactionLedgersRequest>
    const transactionId = typeof payload.transactionId === "string" ? payload.transactionId : ""
    const ledgerIds = readLedgerIds(payload.ledgerIds)
    if (!UUID_PATTERN.test(transactionId)) return badRequest("账单编号不正确")
    if (!ledgerIds) return badRequest("账本选择不正确")

    const supabase = createClient(await cookies())
    await getOwnedAccountingTransaction(supabase, user.id, transactionId)
    await setTransactionLedgers(supabase, transactionId, ledgerIds)
    return ok(
      await getOwnedAccountingTransaction(supabase, user.id, transactionId),
      "账本归属已保存"
    )
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
