import { cookies } from "next/headers"

import { badRequest, created, unauthorized } from "@/lib/response"
import { accountingLedgerRouteError, readName } from "@/lib/server/accounting-ledger-route"
import { createAccountingLedger } from "@/lib/server/accounting-ledgers"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type { CreateLedgerRequest } from "@/types/accounting-ledgers"

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<CreateLedgerRequest>
    const name = readName(payload.name)
    if (!name) return badRequest("账本名称需要 1 至 40 个字")

    return created(
      await createAccountingLedger(createClient(await cookies()), user.id, user.email, name),
      "账本已创建"
    )
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
