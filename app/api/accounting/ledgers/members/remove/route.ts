import { cookies } from "next/headers"

import { badRequest, ok, unauthorized } from "@/lib/response"
import { accountingLedgerRouteError, UUID_PATTERN } from "@/lib/server/accounting-ledger-route"
import { removeAccountingLedgerMember } from "@/lib/server/accounting-ledgers"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type {
  RemoveLedgerMemberRequest,
  RemoveLedgerMemberResponse,
} from "@/types/accounting-ledgers"

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<RemoveLedgerMemberRequest>
    const ledgerId = typeof payload.ledgerId === "string" ? payload.ledgerId : ""
    const userId = typeof payload.userId === "string" ? payload.userId : ""
    if (!UUID_PATTERN.test(ledgerId) || !UUID_PATTERN.test(userId)) {
      return badRequest("账本或成员编号不正确")
    }

    await removeAccountingLedgerMember(createClient(await cookies()), user.id, ledgerId, userId)
    return ok(
      { ledgerId, userId } satisfies RemoveLedgerMemberResponse,
      user.id === userId ? "已退出账本" : "成员已移除"
    )
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
