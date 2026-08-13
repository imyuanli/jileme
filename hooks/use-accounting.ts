"use client"

import useSWR from "swr"

import {
  createAccountingTransaction,
  getAccountingMonth,
  removeAccountingBudget,
  setAccountingBudget,
  type CreateAccountingTransactionInput,
  type SetAccountingBudgetInput,
} from "@/lib/api/accounting"

export function useAccounting(month: string) {
  const key = `/api/accounting?month=${month}`
  const query = useSWR(key, getAccountingMonth)

  async function addTransaction(input: CreateAccountingTransactionInput) {
    await createAccountingTransaction(input)
    await query.mutate()
  }

  async function saveBudget(input: SetAccountingBudgetInput) {
    await setAccountingBudget(input)
    await query.mutate()
  }

  async function removeBudget() {
    await removeAccountingBudget()
    await query.mutate()
  }

  return {
    ...query,
    addTransaction,
    saveBudget,
    removeBudget,
  }
}
