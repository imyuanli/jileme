"use client"

import useSWR from "swr"

import {
  createAccountingTransaction,
  getAccountingMonth,
  removeAccountingLimit,
  setAccountingLimit,
  type CreateAccountingTransactionInput,
  type SetAccountingLimitInput,
} from "@/lib/api/accounting"

export function useAccounting(month: string) {
  const key = `/api/accounting?month=${month}`
  const query = useSWR(key, getAccountingMonth)

  async function addTransaction(input: CreateAccountingTransactionInput) {
    await createAccountingTransaction(input)
    await query.mutate()
  }

  async function saveLimit(input: SetAccountingLimitInput) {
    await setAccountingLimit(input)
    await query.mutate()
  }

  async function deleteLimit(input: Pick<SetAccountingLimitInput, "period" | "periodStart">) {
    await removeAccountingLimit(input.period, input.periodStart)
    await query.mutate()
  }

  return {
    ...query,
    addTransaction,
    saveLimit,
    deleteLimit,
  }
}
