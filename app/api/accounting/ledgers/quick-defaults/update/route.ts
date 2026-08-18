import { cookies } from "next/headers"

import { badRequest, ok, unauthorized } from "@/lib/response"
import { accountingLedgerRouteError, readLedgerIds } from "@/lib/server/accounting-ledger-route"
import { replaceQuickLedgerDefaults } from "@/lib/server/accounting-ledgers"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type {
  UpdateQuickLedgerDefaultsRequest,
  UpdateQuickLedgerDefaultsResponse,
} from "@/types/accounting-ledgers"

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<UpdateQuickLedgerDefaultsRequest>
    const ledgerIds = readLedgerIds(payload.ledgerIds)
    if (!ledgerIds) return badRequest("账本选择不正确")

    await replaceQuickLedgerDefaults(createClient(await cookies()), user.id, ledgerIds)
    return ok(
      { ledgerIds } satisfies UpdateQuickLedgerDefaultsResponse,
      ledgerIds.length ? "快速记账账本已保存" : "已取消快速记账默认账本"
    )
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
