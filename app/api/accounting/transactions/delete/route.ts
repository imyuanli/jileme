import { cookies } from "next/headers"

import { badRequest, ok, unauthorized } from "@/lib/response"
import { deleteAccountingTransaction } from "@/lib/server/accounting"
import { accountingLedgerRouteError, UUID_PATTERN } from "@/lib/server/accounting-ledger-route"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type {
  DeleteAccountingTransactionRequest,
  DeleteAccountingTransactionResponse,
} from "@/types/accounting"

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<DeleteAccountingTransactionRequest>
    const transactionId = typeof payload.transactionId === "string" ? payload.transactionId : ""
    if (!UUID_PATTERN.test(transactionId)) return badRequest("账单编号不正确")

    await deleteAccountingTransaction(createClient(await cookies()), user.id, transactionId)
    return ok({ transactionId } satisfies DeleteAccountingTransactionResponse, "账单已删除")
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
