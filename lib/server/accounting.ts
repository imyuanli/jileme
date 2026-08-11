import type { SupabaseClient } from "@supabase/supabase-js"

import type {
  AccountingLimitStatus,
  AccountingMonthData,
  AccountingPeriod,
  AccountingTransaction,
  CreateAccountingTransactionInput,
  SetAccountingLimitInput,
} from "@/lib/api/accounting"

type TransactionRow = {
  id: string
  type: "expense" | "income"
  amount_cents: number
  category: string
  note: string
  occurred_at: string
  occurred_on: string
}

type LimitRow = {
  period: AccountingPeriod
  period_start: string
  amount_cents: number
}

function shiftDate(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function getCurrentPeriodStarts() {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay()

  return {
    day: today,
    week: shiftDate(today, weekday === 0 ? -6 : 1 - weekday),
    month: `${today.slice(0, 7)}-01`,
  }
}

function getNextMonth(month: string) {
  const [year, monthNumber] = month.split("-").map(Number)
  const date = new Date(Date.UTC(year, monthNumber, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-01`
}

function mapTransaction(row: TransactionRow): AccountingTransaction {
  return {
    id: row.id,
    type: row.type,
    amountCents: Number(row.amount_cents),
    category: row.category,
    note: row.note,
    occurredAt: row.occurred_at,
    occurredOn: row.occurred_on,
  }
}

export async function getAccountingMonth(
  supabase: SupabaseClient,
  userId: string,
  month: string
): Promise<AccountingMonthData> {
  const monthStart = `${month}-01`
  const nextMonthStart = getNextMonth(month)
  const periodStarts = getCurrentPeriodStarts()
  const firstCurrentPeriodStart = [
    periodStarts.day,
    periodStarts.week,
    periodStarts.month,
  ].sort()[0]

  const [transactionsResult, spendingResult, limitsResult] = await Promise.all([
    supabase
      .from("accounting_transactions")
      .select("id,type,amount_cents,category,note,occurred_at,occurred_on")
      .eq("user_id", userId)
      .gte("occurred_on", monthStart)
      .lt("occurred_on", nextMonthStart)
      .order("occurred_at", { ascending: false })
      .limit(1000),
    supabase
      .from("accounting_transactions")
      .select("amount_cents,occurred_on")
      .eq("user_id", userId)
      .eq("type", "expense")
      .gte("occurred_on", firstCurrentPeriodStart)
      .lte("occurred_on", periodStarts.day),
    supabase
      .from("accounting_limits")
      .select("period,period_start,amount_cents")
      .eq("user_id", userId)
      .or(
        `and(period.eq.day,period_start.eq.${periodStarts.day}),and(period.eq.week,period_start.eq.${periodStarts.week}),and(period.eq.month,period_start.eq.${periodStarts.month})`
      ),
  ])

  if (transactionsResult.error || spendingResult.error || limitsResult.error) {
    throw new Error("读取账单失败，请稍后再试")
  }

  const transactions = (transactionsResult.data as TransactionRow[]).map(mapTransaction)
  const spending = spendingResult.data as { amount_cents: number; occurred_on: string }[]
  const limitRows = limitsResult.data as LimitRow[]
  const periods: AccountingPeriod[] = ["day", "week", "month"]
  const limits: AccountingLimitStatus[] = periods.map((period) => {
    const row = limitRows.find(
      (limit) => limit.period === period && limit.period_start === periodStarts[period]
    )
    const spentCents = spending
      .filter((transaction) => transaction.occurred_on >= periodStarts[period])
      .reduce((total, transaction) => total + Number(transaction.amount_cents), 0)

    return {
      period,
      periodStart: periodStarts[period],
      amountCents: row ? Number(row.amount_cents) : null,
      spentCents,
    }
  })

  return {
    month,
    incomeCents: transactions
      .filter((transaction) => transaction.type === "income")
      .reduce((total, transaction) => total + transaction.amountCents, 0),
    expenseCents: transactions
      .filter((transaction) => transaction.type === "expense")
      .reduce((total, transaction) => total + transaction.amountCents, 0),
    transactions,
    limits,
  }
}

export async function createAccountingTransaction(
  supabase: SupabaseClient,
  userId: string,
  input: CreateAccountingTransactionInput
) {
  const { data, error } = await supabase
    .from("accounting_transactions")
    .insert({
      user_id: userId,
      type: input.type,
      amount_cents: input.amountCents,
      category: input.category,
      note: input.note,
      occurred_at: input.occurredAt,
    })
    .select("id,type,amount_cents,category,note,occurred_at,occurred_on")
    .single()

  if (error) {
    throw new Error("保存账单失败，请稍后再试")
  }

  return mapTransaction(data as TransactionRow)
}

export async function setAccountingLimit(
  supabase: SupabaseClient,
  userId: string,
  input: SetAccountingLimitInput
) {
  const { error } = await supabase.from("accounting_limits").upsert(
    {
      user_id: userId,
      period: input.period,
      period_start: input.periodStart,
      amount_cents: input.amountCents,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,period,period_start" }
  )

  if (error) {
    throw new Error("保存额度失败，请稍后再试")
  }
}

export async function removeAccountingLimit(
  supabase: SupabaseClient,
  userId: string,
  period: AccountingPeriod,
  periodStart: string
) {
  const { error } = await supabase
    .from("accounting_limits")
    .delete()
    .eq("user_id", userId)
    .eq("period", period)
    .eq("period_start", periodStart)

  if (error) {
    throw new Error("删除额度失败，请稍后再试")
  }
}
