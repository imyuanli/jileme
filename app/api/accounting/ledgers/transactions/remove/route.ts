import { cookies } from "next/headers"

import { badRequest, ok, unauthorized } from "@/lib/response"
import { accountingLedgerRouteError, UUID_PATTERN } from "@/lib/server/accounting-ledger-route"
import { removeLedgerTransaction } from "@/lib/server/accounting-ledgers"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type {
  RemoveLedgerTransactionRequest,
  RemoveLedgerTransactionResponse,
} from "@/types/accounting-ledgers"

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<RemoveLedgerTransactionRequest>
    const ledgerId = typeof payload.ledgerId === "string" ? payload.ledgerId : ""
    const transactionId = typeof payload.transactionId === "string" ? payload.transactionId : ""
    if (!UUID_PATTERN.test(ledgerId) || !UUID_PATTERN.test(transactionId)) {
      return badRequest("账本或账单编号不正确")
    }

    await removeLedgerTransaction(createClient(await cookies()), ledgerId, transactionId)
    return ok(
      { ledgerId, transactionId } satisfies RemoveLedgerTransactionResponse,
      "已从账本移除，原始账单仍然保留"
    )
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
