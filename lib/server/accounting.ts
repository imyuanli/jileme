import type { SupabaseClient } from "@supabase/supabase-js"

import type {
  AccountingBudgetStatus,
  AccountingMonthData,
  AccountingPeriod,
  AccountingTransaction,
  CreateAccountingTransactionInput,
  SetAccountingBudgetInput,
} from "@/lib/api/accounting"
import { getAccountingPeriodStarts } from "@/lib/server/accounting-period"

type TransactionRow = {
  id: string
  type: "expense" | "income"
  amount_cents: number
  category: string
  note: string
  occurred_at: string
  occurred_on: string
}

type BudgetRow = {
  period: AccountingPeriod
  amount_cents: number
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
  const periodStarts = getAccountingPeriodStarts()
  const firstCurrentPeriodStart = [
    periodStarts.day,
    periodStarts.week,
    periodStarts.month,
  ].sort()[0]

  const [transactionsResult, spendingResult, budgetResult] = await Promise.all([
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
      .from("accounting_budget_settings")
      .select("period,amount_cents")
      .eq("user_id", userId)
      .maybeSingle(),
  ])

  if (transactionsResult.error || spendingResult.error || budgetResult.error) {
    throw new Error("读取账单失败，请稍后再试")
  }

  const transactions = (transactionsResult.data as TransactionRow[]).map(mapTransaction)
  const spending = spendingResult.data as { amount_cents: number; occurred_on: string }[]
  const budgetRow = budgetResult.data as BudgetRow | null
  const budget: AccountingBudgetStatus | null = budgetRow
    ? {
        period: budgetRow.period,
        amountCents: Number(budgetRow.amount_cents),
        spentCents: spending
          .filter((transaction) => transaction.occurred_on >= periodStarts[budgetRow.period])
          .reduce((total, transaction) => total + Number(transaction.amount_cents), 0),
      }
    : null

  return {
    month,
    incomeCents: transactions
      .filter((transaction) => transaction.type === "income")
      .reduce((total, transaction) => total + transaction.amountCents, 0),
    expenseCents: transactions
      .filter((transaction) => transaction.type === "expense")
      .reduce((total, transaction) => total + transaction.amountCents, 0),
    transactions,
    budget,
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

export async function setAccountingBudget(
  supabase: SupabaseClient,
  userId: string,
  input: SetAccountingBudgetInput
) {
  const { error } = await supabase.from("accounting_budget_settings").upsert(
    {
      user_id: userId,
      period: input.period,
      amount_cents: input.amountCents,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  )

  if (error) {
    throw new Error("保存预算失败，请稍后再试")
  }
}

export async function removeAccountingBudget(supabase: SupabaseClient, userId: string) {
  const { error } = await supabase.from("accounting_budget_settings").delete().eq("user_id", userId)

  if (error) {
    throw new Error("关闭预算失败，请稍后再试")
  }
}
