export type AccountingType = "expense" | "income"
export type AccountingPeriod = "day" | "week" | "month"

export type AccountingLedgerAssignment = {
  id: string
  name: string
}

export type AccountingTransaction = {
  id: string
  type: AccountingType
  amountCents: number
  category: string
  note: string
  occurredOn: string
  createdAt: string
  ledgerAssignments: AccountingLedgerAssignment[]
}

export type AccountingLedgerSelection =
  { mode: "quick-defaults" } | { mode: "explicit"; ledgerIds: string[] }

export type AccountingBudgetStatus = {
  period: AccountingPeriod
  amountCents: number
  spentCents: number
}

export type AccountingOverview = {
  month: string
  incomeCents: number
  expenseCents: number
  transactions: AccountingTransaction[]
  budget: AccountingBudgetStatus | null
}

export type AccountingAnalysisMonthSummary = {
  month: string
  incomeCents: number
  expenseCents: number
  balanceCents: number
}

export type AccountingAnalysisCategorySummary = {
  category: string
  amountCents: number
  transactionCount: number
  previousMonthAmountCents: number
}

export type AccountingAnalysis = {
  month: string
  summary: Omit<AccountingAnalysisMonthSummary, "month">
  trend: AccountingAnalysisMonthSummary[]
  categories: Record<AccountingType, AccountingAnalysisCategorySummary[]>
  rankings: Record<AccountingType, AccountingTransaction[]>
}

export type CreateAccountingTransactionRequest = {
  type: AccountingType
  amountCents: number
  category: string
  note: string
  occurredOn: string
  ledgerSelection: AccountingLedgerSelection
  clientEventId?: string
}

export type CreateAccountingTransactionResponse = AccountingTransaction

export type UpdateAccountingTransactionRequest = Omit<
  CreateAccountingTransactionRequest,
  "ledgerSelection"
> & {
  transactionId: string
  ledgerIds: string[]
}

export type UpdateAccountingTransactionResponse = AccountingTransaction

export type DeleteAccountingTransactionRequest = {
  transactionId: string
}

export type DeleteAccountingTransactionResponse = DeleteAccountingTransactionRequest

export type UpdateAccountingBudgetRequest = {
  period: AccountingPeriod
  amountCents: number
}

export type UpdateAccountingBudgetResponse = UpdateAccountingBudgetRequest

export type DeleteAccountingBudgetResponse = {
  deleted: true
}
