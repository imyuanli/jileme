import { cookies } from "next/headers"

import { ACCOUNTING_CATEGORY_CODES } from "@/lib/constants/accounting"
import { isDateKey } from "@/lib/date-key"
import { badRequest, ok, unauthorized } from "@/lib/response"
import { updateAccountingTransaction } from "@/lib/server/accounting"
import {
  accountingLedgerRouteError,
  readLedgerIds,
  UUID_PATTERN,
} from "@/lib/server/accounting-ledger-route"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type { AccountingType, UpdateAccountingTransactionRequest } from "@/types/accounting"

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<UpdateAccountingTransactionRequest>
    const transactionId = typeof payload.transactionId === "string" ? payload.transactionId : ""
    const type: AccountingType | null =
      payload.type === "expense" || payload.type === "income" ? payload.type : null
    const note = typeof payload.note === "string" ? payload.note.trim() : ""
    const category = typeof payload.category === "string" ? payload.category : ""
    const occurredOn = typeof payload.occurredOn === "string" ? payload.occurredOn : ""
    const ledgerIds = readLedgerIds(payload.ledgerIds)

    if (!UUID_PATTERN.test(transactionId)) return badRequest("账单编号不正确")
    if (!type || !ACCOUNTING_CATEGORY_CODES[type].has(category)) {
      return badRequest("请选择正确的收支分类")
    }
    if (!ledgerIds) return badRequest("账本选择不正确")
    if (
      !Number.isSafeInteger(payload.amountCents) ||
      Number(payload.amountCents) <= 0 ||
      Number(payload.amountCents) >= 100000000000
    ) {
      return badRequest("请输入正确的金额")
    }
    if (note.length > 200) return badRequest("备注最多 200 个字")
    if (!isDateKey(occurredOn)) return badRequest("请选择正确的记账日期")

    return ok(
      await updateAccountingTransaction(createClient(await cookies()), user.id, {
        transactionId,
        type,
        amountCents: Number(payload.amountCents),
        category,
        note,
        occurredOn,
        ledgerIds,
      }),
      "账单已保存"
    )
  } catch (error) {
    return accountingLedgerRouteError(error)
  }
}
