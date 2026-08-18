import { cookies } from "next/headers"

import { badRequest, ok, unauthorized } from "@/lib/response"
import { accountingLedgerRouteError, UUID_PATTERN } from "@/lib/server/accounting-ledger-route"
import { resetAccountingLedgerInvite } from "@/lib/server/accounting-ledgers"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type { ResetLedgerInviteRequest } from "@/types/accounting-ledgers"

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<ResetLedgerInviteRequest>
    const ledgerId = typeof payload.ledgerId === "string" ? payload.ledgerId : ""
    if (!UUID_PATTERN.test(ledgerId)) return badRequest("账本编号不正确")

    return ok(
      await resetAccountingLedgerInvite(createClient(await cookies()), user.id, ledgerId),
      "邀请链接已重置"
    )
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
