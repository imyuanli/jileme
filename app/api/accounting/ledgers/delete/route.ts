import { cookies } from "next/headers"

import { badRequest, ok, unauthorized } from "@/lib/response"
import { accountingLedgerRouteError, UUID_PATTERN } from "@/lib/server/accounting-ledger-route"
import { deleteAccountingLedger } from "@/lib/server/accounting-ledgers"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type { DeleteLedgerRequest, DeleteLedgerResponse } from "@/types/accounting-ledgers"

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<DeleteLedgerRequest>
    const ledgerId = typeof payload.ledgerId === "string" ? payload.ledgerId : ""
    if (!UUID_PATTERN.test(ledgerId)) return badRequest("账本编号不正确")

    await deleteAccountingLedger(createClient(await cookies()), user.id, ledgerId)
    return ok({ ledgerId } satisfies DeleteLedgerResponse, "账本已删除，原始账单仍然保留")
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
