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

export type AccountingLimitStatus = {
  period: AccountingPeriod
  periodStart: string
  amountCents: number | null
  spentCents: number
}

export type AccountingMonthData = {
  month: string
  incomeCents: number
  expenseCents: number
  transactions: AccountingTransaction[]
  limits: AccountingLimitStatus[]
}

export type CreateAccountingTransactionInput = {
  type: AccountingType
  amountCents: number
  category: string
  note: string
  occurredAt: string
}

export type SetAccountingLimitInput = {
  period: AccountingPeriod
  periodStart: string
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

export function setAccountingLimit(input: SetAccountingLimitInput) {
  return fetcher.put<null, SetAccountingLimitInput>("/api/accounting/limits", input)
}

export function removeAccountingLimit(period: AccountingPeriod, periodStart: string) {
  const params = new URLSearchParams({ period, periodStart })
  return fetcher.delete<null>(`/api/accounting/limits?${params}`)
}
