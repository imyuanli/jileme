import { cookies } from "next/headers"

import { ACCOUNTING_CATEGORY_CODES } from "@/lib/constants/accounting"
import { isDateKey } from "@/lib/date-key"
import { badRequest, created, fail, unauthorized } from "@/lib/response"
import { createAccountingTransaction } from "@/lib/server/accounting"
import { readLedgerIds } from "@/lib/server/accounting-ledger-route"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type {
  AccountingLedgerSelection,
  AccountingType,
  CreateAccountingTransactionRequest,
} from "@/types/accounting"

function parseLedgerSelection(value: unknown): AccountingLedgerSelection | null {
  if (typeof value !== "object" || value === null || !("mode" in value)) return null
  if (value.mode === "quick-defaults") return { mode: "quick-defaults" }
  if (value.mode !== "explicit" || !("ledgerIds" in value)) return null

  const ledgerIds = readLedgerIds(value.ledgerIds)
  return ledgerIds ? { mode: "explicit", ledgerIds } : null
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<CreateAccountingTransactionRequest>
    const type: AccountingType | null =
      payload.type === "expense" || payload.type === "income" ? payload.type : null
    const note = typeof payload.note === "string" ? payload.note.trim() : ""
    const category = typeof payload.category === "string" ? payload.category : ""
    const occurredOn = typeof payload.occurredOn === "string" ? payload.occurredOn : ""
    const ledgerSelection = parseLedgerSelection(payload.ledgerSelection)

    if (!type || !ACCOUNTING_CATEGORY_CODES[type].has(category)) {
      return badRequest("请选择正确的收支分类")
    }
    if (!ledgerSelection) return badRequest("账本选择不正确")
    if (
      !Number.isSafeInteger(payload.amountCents) ||
      Number(payload.amountCents) <= 0 ||
      Number(payload.amountCents) >= 100000000000
    ) {
      return badRequest("请输入正确的金额")
    }
    if (note.length > 200) return badRequest("备注最多 200 个字")
    if (!isDateKey(occurredOn)) return badRequest("请选择正确的记账日期")

    const transaction = await createAccountingTransaction(createClient(await cookies()), user.id, {
      type,
      category,
      amountCents: Number(payload.amountCents),
      note,
      occurredOn,
      ledgerSelection,
    })
    return created(transaction, "已记下这笔账")
  } catch (error) {
    if (error instanceof SyntaxError) return badRequest("请求内容不正确")
    return fail(error)
  }
}
