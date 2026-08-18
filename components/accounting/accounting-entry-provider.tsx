"use client"

import { createContext, type ReactNode, useContext, useState } from "react"
import { mutate } from "swr"
import useSWRMutation from "swr/mutation"

import { AccountingEntryDrawer } from "@/components/accounting/accounting-entry-drawer"
import { fetcher, RequestError } from "@/lib/request"
import type {
  AccountingTransaction,
  CreateAccountingTransactionRequest,
  CreateAccountingTransactionResponse,
  UpdateAccountingTransactionRequest,
  UpdateAccountingTransactionResponse,
} from "@/types/accounting"

type AccountingEntryContextValue = {
  openAccountingEntry: () => void
  openAccountingEntryForLedgers: (ledgerIds: string[]) => void
  openAccountingEntryForEdit: (transaction: AccountingTransaction) => void
}

const AccountingEntryContext = createContext<AccountingEntryContextValue | null>(null)

export function useAccountingEntry() {
  const context = useContext(AccountingEntryContext)

  if (!context) {
    throw new Error("useAccountingEntry must be used within AccountingEntryProvider")
  }

  return context
}

export function AccountingEntryProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [formSessionId, setFormSessionId] = useState(0)
  const [initialLedgerIds, setInitialLedgerIds] = useState<string[]>([])
  const [editingTransaction, setEditingTransaction] = useState<AccountingTransaction | null>(null)

  async function refreshAccountingData() {
    await Promise.all([
      mutate((key) => typeof key === "string" && key.startsWith("/api/home/day?")),
      mutate((key) => typeof key === "string" && key.startsWith("/api/accounting/overview?")),
      mutate((key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/list?")),
      mutate((key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/detail?")),
    ])
  }

  const { trigger: createTransaction } = useSWRMutation<
    CreateAccountingTransactionResponse,
    RequestError,
    string,
    CreateAccountingTransactionRequest
  >("/api/accounting/transactions/create", fetcher.post, {
    onSuccess: refreshAccountingData,
  })
  const { trigger: updateTransaction } = useSWRMutation<
    UpdateAccountingTransactionResponse,
    RequestError,
    string,
    UpdateAccountingTransactionRequest
  >("/api/accounting/transactions/update", fetcher.post, {
    onSuccess: refreshAccountingData,
  })

  function beginAccountingEntry(
    ledgerIds: string[],
    transaction: AccountingTransaction | null = null
  ) {
    setInitialLedgerIds(ledgerIds)
    setEditingTransaction(transaction)
    setFormSessionId((current) => current + 1)
    setOpen(true)
  }

  function openAccountingEntry() {
    beginAccountingEntry([])
  }

  function openAccountingEntryForLedgers(ledgerIds: string[]) {
    beginAccountingEntry(ledgerIds)
  }

  function openAccountingEntryForEdit(transaction: AccountingTransaction) {
    beginAccountingEntry(
      transaction.ledgerAssignments.map((ledger) => ledger.id),
      transaction
    )
  }

  async function handleSubmit(input: CreateAccountingTransactionRequest) {
    if (editingTransaction && input.ledgerSelection.mode === "explicit") {
      await updateTransaction({
        transactionId: editingTransaction.id,
        type: input.type,
        amountCents: input.amountCents,
        category: input.category,
        note: input.note,
        occurredOn: input.occurredOn,
        ledgerIds: input.ledgerSelection.ledgerIds,
      })
      return
    }

    await createTransaction(input)
  }

  return (
    <AccountingEntryContext.Provider
      value={{ openAccountingEntry, openAccountingEntryForLedgers, openAccountingEntryForEdit }}
    >
      {children}
      <AccountingEntryDrawer
        open={open}
        formSessionId={formSessionId}
        initialLedgerIds={initialLedgerIds}
        transaction={editingTransaction}
        onOpenChange={setOpen}
        onSubmit={handleSubmit}
      />
    </AccountingEntryContext.Provider>
  )
}
