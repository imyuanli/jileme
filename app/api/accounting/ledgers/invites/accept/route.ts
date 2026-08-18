import { cookies } from "next/headers"

import { badRequest, ok, unauthorized } from "@/lib/response"
import { accountingLedgerRouteError } from "@/lib/server/accounting-ledger-route"
import { acceptAccountingLedgerInvite } from "@/lib/server/accounting-ledgers"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type {
  AcceptLedgerInviteRequest,
  AcceptLedgerInviteResponse,
} from "@/types/accounting-ledgers"

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<AcceptLedgerInviteRequest>
    const token = typeof payload.token === "string" ? payload.token.trim() : ""
    if (!/^[A-Za-z0-9_-]{40,80}$/.test(token)) return badRequest("邀请链接无效")

    const ledgerId = await acceptAccountingLedgerInvite(
      createClient(await cookies()),
      token,
      user.email
    )
    return ok({ ledgerId } satisfies AcceptLedgerInviteResponse, "已加入账本")
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
