import type { SupabaseClient } from "@supabase/supabase-js"

import type {
  AccountingBudgetStatus,
  AccountingOverview,
  AccountingPeriod,
  AccountingTransaction,
  CreateAccountingTransactionRequest,
  UpdateAccountingTransactionRequest,
  UpdateAccountingBudgetRequest,
} from "@/types/accounting"
import { AccountingLedgerError } from "@/lib/server/accounting-ledger-error"
import { getAccountingPeriodStarts } from "@/lib/server/accounting-period"

type TransactionRow = {
  id: string
  type: "expense" | "income"
  amount_cents: number
  category: string
  note: string
  occurred_on: string
  created_at: string
  accounting_transaction_ledgers?: TransactionLedgerRow[]
}

type TransactionLedgerRow = {
  ledger_id: string
  accounting_ledgers: { id: string; name: string } | { id: string; name: string }[] | null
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

export function mapAccountingTransaction(row: TransactionRow): AccountingTransaction {
  const ledgerAssignments = (row.accounting_transaction_ledgers ?? []).flatMap((relation) => {
    const ledger = Array.isArray(relation.accounting_ledgers)
      ? relation.accounting_ledgers[0]
      : relation.accounting_ledgers

    return ledger ? [{ id: ledger.id, name: ledger.name }] : []
  })

  return {
    id: row.id,
    type: row.type,
    amountCents: Number(row.amount_cents),
    category: row.category,
    note: row.note,
    occurredOn: row.occurred_on,
    createdAt: row.created_at,
    ledgerAssignments,
  }
}

const TRANSACTION_SELECT =
  "id,type,amount_cents,category,note,occurred_on,created_at,accounting_transaction_ledgers(ledger_id,accounting_ledgers(id,name))"

const ACCOUNTING_TRANSACTION_PAGE_SIZE = 1000

async function getAccountingTransactionsForMonth(
  supabase: SupabaseClient,
  userId: string,
  monthStart: string,
  nextMonthStart: string
) {
  const transactions: TransactionRow[] = []

  for (let from = 0; ; from += ACCOUNTING_TRANSACTION_PAGE_SIZE) {
    const { data, error } = await supabase
      .from("accounting_transactions")
      .select(TRANSACTION_SELECT)
      .eq("user_id", userId)
      .gte("occurred_on", monthStart)
      .lt("occurred_on", nextMonthStart)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, from + ACCOUNTING_TRANSACTION_PAGE_SIZE - 1)

    if (error) throw new Error("读取账单失败，请稍后再试")

    const page = data as TransactionRow[]
    transactions.push(...page)
    if (page.length < ACCOUNTING_TRANSACTION_PAGE_SIZE) return transactions
  }
}

export async function getAccountingMonth(
  supabase: SupabaseClient,
  userId: string,
  month: string
): Promise<AccountingOverview> {
  const monthStart = `${month}-01`
  const nextMonthStart = getNextMonth(month)
  const periodStarts = getAccountingPeriodStarts()
  const firstCurrentPeriodStart = [
    periodStarts.day,
    periodStarts.week,
    periodStarts.month,
  ].sort()[0]

  const [transactionRows, spendingResult, budgetResult] = await Promise.all([
    getAccountingTransactionsForMonth(supabase, userId, monthStart, nextMonthStart),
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

  if (spendingResult.error || budgetResult.error) {
    throw new Error("读取账单失败，请稍后再试")
  }

  const transactions = transactionRows.map(mapAccountingTransaction)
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
  input: CreateAccountingTransactionRequest
) {
  const explicitLedgerIds =
    input.ledgerSelection.mode === "explicit" ? input.ledgerSelection.ledgerIds : []
  const { data, error } = await supabase
    .rpc("create_accounting_transaction_with_ledgers", {
      p_type: input.type,
      p_amount_cents: input.amountCents,
      p_category: input.category,
      p_note: input.note,
      p_occurred_on: input.occurredOn,
      p_use_quick_defaults: input.ledgerSelection.mode === "quick-defaults",
      p_ledger_ids: explicitLedgerIds,
      p_client_event_id: input.clientEventId ?? undefined,
    })
    .single()

  if (error) {
    throw new Error("保存账单失败，请稍后再试")
  }

  const transactionId = (data as TransactionRow).id
  const { data: transaction, error: transactionError } = await supabase
    .from("accounting_transactions")
    .select(TRANSACTION_SELECT)
    .eq("id", transactionId)
    .eq("user_id", userId)
    .single()

  if (transactionError) {
    throw new Error("账单已保存，但读取结果失败，请刷新后查看")
  }

  return mapAccountingTransaction(transaction as TransactionRow)
}

export async function getOwnedAccountingTransaction(
  supabase: SupabaseClient,
  userId: string,
  transactionId: string
) {
  const { data, error } = await supabase
    .from("accounting_transactions")
    .select(TRANSACTION_SELECT)
    .eq("id", transactionId)
    .eq("user_id", userId)
    .maybeSingle()

  if (error || !data) {
    throw new AccountingLedgerError("LEDGER_FORBIDDEN", "账单不存在或你无权操作")
  }

  return mapAccountingTransaction(data as TransactionRow)
}

export async function updateAccountingTransaction(
  supabase: SupabaseClient,
  userId: string,
  input: UpdateAccountingTransactionRequest
) {
  await getOwnedAccountingTransaction(supabase, userId, input.transactionId)

  const { data, error } = await supabase
    .rpc("update_accounting_transaction_with_ledgers", {
      p_transaction_id: input.transactionId,
      p_type: input.type,
      p_amount_cents: input.amountCents,
      p_category: input.category,
      p_note: input.note,
      p_occurred_on: input.occurredOn,
      p_ledger_ids: input.ledgerIds,
    })
    .single()

  if (error || !data) {
    throw new Error("保存账单修改失败，请稍后再试")
  }

  return getOwnedAccountingTransaction(supabase, userId, input.transactionId)
}

export async function deleteAccountingTransaction(
  supabase: SupabaseClient,
  userId: string,
  transactionId: string
) {
  await getOwnedAccountingTransaction(supabase, userId, transactionId)

  const { data, error } = await supabase
    .from("accounting_transactions")
    .delete()
    .eq("id", transactionId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle()

  if (error) throw new Error("删除账单失败，请稍后再试")
  if (!data) {
    throw new AccountingLedgerError("LEDGER_FORBIDDEN", "账单不存在或你无权操作")
  }
}

export async function setAccountingBudget(
  supabase: SupabaseClient,
  userId: string,
  input: UpdateAccountingBudgetRequest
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
