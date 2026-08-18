import { cookies } from "next/headers"

import { badRequest, ok, unauthorized } from "@/lib/response"
import {
  accountingLedgerRouteError,
  readName,
  UUID_PATTERN,
} from "@/lib/server/accounting-ledger-route"
import { updateAccountingLedger } from "@/lib/server/accounting-ledgers"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type { UpdateLedgerRequest } from "@/types/accounting-ledgers"

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<UpdateLedgerRequest>
    const ledgerId = typeof payload.ledgerId === "string" ? payload.ledgerId : ""
    const name = readName(payload.name)
    if (!UUID_PATTERN.test(ledgerId)) return badRequest("账本编号不正确")
    if (!name) return badRequest("账本名称需要 1 至 40 个字")

    return ok(
      await updateAccountingLedger(createClient(await cookies()), user.id, ledgerId, name),
      "账本名称已保存"
    )
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
