import { cookies } from "next/headers"

import { badRequest, ok, unauthorized } from "@/lib/response"
import {
  accountingLedgerRouteError,
  readMemberRole,
  UUID_PATTERN,
} from "@/lib/server/accounting-ledger-route"
import { updateAccountingLedgerMember } from "@/lib/server/accounting-ledgers"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type { UpdateLedgerMemberRequest } from "@/types/accounting-ledgers"

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<UpdateLedgerMemberRequest>
    const ledgerId = typeof payload.ledgerId === "string" ? payload.ledgerId : ""
    const userId = typeof payload.userId === "string" ? payload.userId : ""
    const role = readMemberRole(payload.role)
    if (!UUID_PATTERN.test(ledgerId) || !UUID_PATTERN.test(userId)) {
      return badRequest("账本或成员编号不正确")
    }
    if (!role) return badRequest("成员权限不正确")

    return ok(
      await updateAccountingLedgerMember(
        createClient(await cookies()),
        user.id,
        ledgerId,
        userId,
        role
      ),
      "成员权限已保存"
    )
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
