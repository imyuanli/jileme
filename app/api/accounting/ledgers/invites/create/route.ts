import { cookies } from "next/headers"

import { badRequest, created, unauthorized } from "@/lib/response"
import {
  accountingLedgerRouteError,
  readMemberRole,
  UUID_PATTERN,
} from "@/lib/server/accounting-ledger-route"
import { createAccountingLedgerInvite } from "@/lib/server/accounting-ledgers"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type { CreateLedgerInviteRequest } from "@/types/accounting-ledgers"

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<CreateLedgerInviteRequest>
    const ledgerId = typeof payload.ledgerId === "string" ? payload.ledgerId : ""
    const role = readMemberRole(payload.role)
    if (!UUID_PATTERN.test(ledgerId)) return badRequest("账本编号不正确")
    if (!role) return badRequest("邀请权限不正确")

    return created(
      await createAccountingLedgerInvite(createClient(await cookies()), user.id, ledgerId, role),
      "邀请链接已创建，7 天内有效"
    )
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
