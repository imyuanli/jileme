import { fetcher } from "@/lib/request"

export type AccountingType = "expense" | "income"
export type AccountingPeriod = "day" | "week" | "month"

export type AccountingTransaction = {
  id: string
  type: AccountingType
  amountCents: number
  category: string
  note: string
  occurredAt: string
  occurredOn: string
}

export type AccountingBudgetStatus = {
  period: AccountingPeriod
  amountCents: number
  spentCents: number
}

export type AccountingMonthData = {
  month: string
  incomeCents: number
  expenseCents: number
  transactions: AccountingTransaction[]
  budget: AccountingBudgetStatus | null
}

export type CreateAccountingTransactionInput = {
  type: AccountingType
  amountCents: number
  category: string
  note: string
  occurredAt: string
}

export type SetAccountingBudgetInput = {
  period: AccountingPeriod
  amountCents: number
}

export function getAccountingMonth(url: string) {
  return fetcher.get<AccountingMonthData>(url)
}

export function createAccountingTransaction(input: CreateAccountingTransactionInput) {
  return fetcher.post<AccountingTransaction, CreateAccountingTransactionInput>(
    "/api/accounting",
    input
  )
}

export function setAccountingBudget(input: SetAccountingBudgetInput) {
  return fetcher.put<null, SetAccountingBudgetInput>("/api/accounting/budget", input)
}

export function removeAccountingBudget() {
  return fetcher.delete<null>("/api/accounting/budget")
}
