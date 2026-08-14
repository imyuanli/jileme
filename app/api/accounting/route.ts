import { cookies } from "next/headers"

import type { AccountingType, CreateAccountingTransactionInput } from "@/lib/api/accounting"
import { ACCOUNTING_CATEGORY_CODES } from "@/lib/constants/accounting"
import { badRequest, created, fail, ok, unauthorized } from "@/lib/response"
import { createAccountingTransaction, getAccountingMonth } from "@/lib/server/accounting"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"

function isValidMonth(month: string) {
  if (!/^\d{4}-\d{2}$/.test(month)) return false

  const [year, monthNumber] = month.split("-").map(Number)
  return year >= 2000 && year <= 2100 && monthNumber >= 1 && monthNumber <= 12
}

function isValidDateKey(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))

  return (
    year >= 2000 &&
    year <= 2100 &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const month = new URL(request.url).searchParams.get("month") ?? ""
    if (!isValidMonth(month)) return badRequest("月份格式不正确")

    const supabase = createClient(await cookies())
    return ok(await getAccountingMonth(supabase, user.id, month))
  } catch (error) {
    return fail(error)
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    const payload = (await request.json()) as Partial<CreateAccountingTransactionInput>
    const type: AccountingType | null =
      payload.type === "expense" || payload.type === "income" ? payload.type : null
    const note = typeof payload.note === "string" ? payload.note.trim() : ""
    const category = typeof payload.category === "string" ? payload.category : ""
    const occurredOn = typeof payload.occurredOn === "string" ? payload.occurredOn : ""

    if (!type || !ACCOUNTING_CATEGORY_CODES[type].has(category)) {
      return badRequest("请选择正确的收支分类")
    }

    if (
      !Number.isSafeInteger(payload.amountCents) ||
      Number(payload.amountCents) <= 0 ||
      Number(payload.amountCents) >= 100000000000
    ) {
      return badRequest("请输入正确的金额")
    }

    if (note.length > 200) return badRequest("备注最多 200 个字")
    if (!isValidDateKey(occurredOn)) {
      return badRequest("请选择正确的记账日期")
    }

    const supabase = createClient(await cookies())
    const transaction = await createAccountingTransaction(supabase, user.id, {
      type,
      category,
      amountCents: Number(payload.amountCents),
      note,
      occurredOn,
    })

    return created(transaction, "已记下这笔账")
  } catch (error) {
    if (error instanceof SyntaxError) return badRequest("请求内容不正确")
    return fail(error)
  }
}
