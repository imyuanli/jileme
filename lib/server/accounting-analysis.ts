import type { SupabaseClient } from "@supabase/supabase-js"

import { AccountingLedgerError } from "@/lib/server/accounting-ledger-error"
import type {
  AccountingAnalysis,
  AccountingAnalysisCategorySummary,
  AccountingAnalysisMonthSummary,
  AccountingTransaction,
  AccountingType,
} from "@/types/accounting"

type AnalysisInput = {
  month: string
  ledgerIds: string[]
  includeUnassigned: boolean
}

type TransactionLedgerRow = {
  ledger_id: string
  accounting_ledgers: { id: string; name: string } | { id: string; name: string }[] | null
}

type AnalysisTransactionRow = {
  id: string
  type: AccountingType
  amount_cents: number
  category: string
  note: string
  occurred_on: string
  created_at: string
  accounting_transaction_ledgers?: TransactionLedgerRow[]
}

type CategoryAccumulator = {
  amountCents: number
  transactionCount: number
}

const ANALYSIS_MONTH_COUNT = 6
const ANALYSIS_RANKING_LIMIT = 10
const ACCOUNTING_TRANSACTION_PAGE_SIZE = 1000
const ANALYSIS_TRANSACTION_SELECT =
  "id,type,amount_cents,category,note,occurred_on,created_at,accounting_transaction_ledgers(ledger_id,accounting_ledgers(id,name))"

function moveMonth(month: string, offset: number) {
  const [year, monthNumber] = month.split("-").map(Number)
  const date = new Date(Date.UTC(year, monthNumber - 1 + offset, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`
}

function mapTransaction(row: AnalysisTransactionRow): AccountingTransaction {
  return {
    id: row.id,
    type: row.type,
    amountCents: Number(row.amount_cents),
    category: row.category,
    note: row.note,
    occurredOn: row.occurred_on,
    createdAt: row.created_at,
    ledgerAssignments: (row.accounting_transaction_ledgers ?? []).flatMap((relation) => {
      const ledger = Array.isArray(relation.accounting_ledgers)
        ? relation.accounting_ledgers[0]
        : relation.accounting_ledgers
      return ledger ? [{ id: ledger.id, name: ledger.name }] : []
    }),
  }
}

async function validateLedgerAccess(supabase: SupabaseClient, ledgerIds: string[]) {
  if (!ledgerIds.length) return

  const { data, error } = await supabase.from("accounting_ledgers").select("id").in("id", ledgerIds)

  if (error) throw new Error("读取账本范围失败，请稍后再试")

  const accessibleIds = new Set((data as { id: string }[]).map((ledger) => ledger.id))
  if (ledgerIds.some((ledgerId) => !accessibleIds.has(ledgerId))) {
    throw new AccountingLedgerError("LEDGER_NOT_FOUND", "账本不存在或你已无法访问")
  }
}

async function getTransactionsForRange(
  supabase: SupabaseClient,
  userId: string,
  rangeStart: string,
  rangeEnd: string
) {
  const transactions: AnalysisTransactionRow[] = []

  for (let from = 0; ; from += ACCOUNTING_TRANSACTION_PAGE_SIZE) {
    const { data, error } = await supabase
      .from("accounting_transactions")
      .select(ANALYSIS_TRANSACTION_SELECT)
      .eq("user_id", userId)
      .gte("occurred_on", rangeStart)
      .lt("occurred_on", rangeEnd)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, from + ACCOUNTING_TRANSACTION_PAGE_SIZE - 1)

    if (error) throw new Error("读取分析数据失败，请稍后再试")

    const page = data as AnalysisTransactionRow[]
    transactions.push(...page)
    if (page.length < ACCOUNTING_TRANSACTION_PAGE_SIZE) return transactions
  }
}

function matchesLedgerScope(row: AnalysisTransactionRow, input: AnalysisInput) {
  if (!input.ledgerIds.length && !input.includeUnassigned) return true

  const assignments = row.accounting_transaction_ledgers ?? []
  if (input.includeUnassigned && assignments.length === 0) return true

  const selectedLedgerIds = new Set(input.ledgerIds)
  return assignments.some((assignment) => selectedLedgerIds.has(assignment.ledger_id))
}

function addCategory(
  categories: Map<string, CategoryAccumulator>,
  transaction: AccountingTransaction
) {
  const current = categories.get(transaction.category) ?? {
    amountCents: 0,
    transactionCount: 0,
  }
  current.amountCents += transaction.amountCents
  current.transactionCount += 1
  categories.set(transaction.category, current)
}

function summarizeCategories(
  current: Map<string, CategoryAccumulator>,
  previous: Map<string, CategoryAccumulator>
): AccountingAnalysisCategorySummary[] {
  return [...current.entries()]
    .map(([category, value]) => ({
      category,
      amountCents: value.amountCents,
      transactionCount: value.transactionCount,
      previousMonthAmountCents: previous.get(category)?.amountCents ?? 0,
    }))
    .sort(
      (first, second) =>
        second.amountCents - first.amountCents || first.category.localeCompare(second.category)
    )
}

function rankTransactions(transactions: AccountingTransaction[], type: AccountingType) {
  return transactions
    .filter((transaction) => transaction.type === type)
    .sort(
      (first, second) =>
        second.amountCents - first.amountCents ||
        second.createdAt.localeCompare(first.createdAt) ||
        second.id.localeCompare(first.id)
    )
    .slice(0, ANALYSIS_RANKING_LIMIT)
}

export async function getAccountingAnalysis(
  supabase: SupabaseClient,
  userId: string,
  input: AnalysisInput
): Promise<AccountingAnalysis> {
  await validateLedgerAccess(supabase, input.ledgerIds)

  const months = Array.from({ length: ANALYSIS_MONTH_COUNT }, (_, index) =>
    moveMonth(input.month, index - (ANALYSIS_MONTH_COUNT - 1))
  )
  const rows = await getTransactionsForRange(
    supabase,
    userId,
    `${months[0]}-01`,
    `${moveMonth(input.month, 1)}-01`
  )
  const transactions = rows.filter((row) => matchesLedgerScope(row, input)).map(mapTransaction)
  const trendByMonth = new Map<string, AccountingAnalysisMonthSummary>(
    months.map((month) => [month, { month, incomeCents: 0, expenseCents: 0, balanceCents: 0 }])
  )
  const previousMonth = moveMonth(input.month, -1)
  const currentCategories: Record<AccountingType, Map<string, CategoryAccumulator>> = {
    expense: new Map(),
    income: new Map(),
  }
  const previousCategories: Record<AccountingType, Map<string, CategoryAccumulator>> = {
    expense: new Map(),
    income: new Map(),
  }
  const currentTransactions: AccountingTransaction[] = []

  for (const transaction of transactions) {
    const transactionMonth = transaction.occurredOn.slice(0, 7)
    const monthSummary = trendByMonth.get(transactionMonth)
    if (monthSummary) {
      if (transaction.type === "income") monthSummary.incomeCents += transaction.amountCents
      else monthSummary.expenseCents += transaction.amountCents
      monthSummary.balanceCents = monthSummary.incomeCents - monthSummary.expenseCents
    }

    if (transactionMonth === input.month) {
      currentTransactions.push(transaction)
      addCategory(currentCategories[transaction.type], transaction)
    } else if (transactionMonth === previousMonth) {
      addCategory(previousCategories[transaction.type], transaction)
    }
  }

  const trend = months.map((month) => trendByMonth.get(month)!)
  const selectedMonth = trend[trend.length - 1]

  return {
    month: input.month,
    summary: {
      incomeCents: selectedMonth.incomeCents,
      expenseCents: selectedMonth.expenseCents,
      balanceCents: selectedMonth.balanceCents,
    },
    trend,
    categories: {
      expense: summarizeCategories(currentCategories.expense, previousCategories.expense),
      income: summarizeCategories(currentCategories.income, previousCategories.income),
    },
    rankings: {
      expense: rankTransactions(currentTransactions, "expense"),
      income: rankTransactions(currentTransactions, "income"),
    },
  }
}
