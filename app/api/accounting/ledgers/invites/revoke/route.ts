import { cookies } from "next/headers"

import { badRequest, ok, unauthorized } from "@/lib/response"
import { accountingLedgerRouteError, UUID_PATTERN } from "@/lib/server/accounting-ledger-route"
import { revokeAccountingLedgerInvite } from "@/lib/server/accounting-ledgers"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type {
  RevokeLedgerInviteRequest,
  RevokeLedgerInviteResponse,
} from "@/types/accounting-ledgers"

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<RevokeLedgerInviteRequest>
    const ledgerId = typeof payload.ledgerId === "string" ? payload.ledgerId : ""
    const inviteId = typeof payload.inviteId === "string" ? payload.inviteId : ""
    if (!UUID_PATTERN.test(ledgerId) || !UUID_PATTERN.test(inviteId)) {
      return badRequest("账本或邀请编号不正确")
    }

    await revokeAccountingLedgerInvite(createClient(await cookies()), user.id, ledgerId, inviteId)
    return ok({ ledgerId, inviteId } satisfies RevokeLedgerInviteResponse, "邀请已撤销")
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
