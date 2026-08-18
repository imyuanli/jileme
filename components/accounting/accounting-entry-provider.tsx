"use client"

import { createContext, type ReactNode, useContext, useState } from "react"
import { mutate } from "swr"
import useSWRMutation from "swr/mutation"

import { AccountingEntryDrawer } from "@/components/accounting/accounting-entry-drawer"
import { fetcher, RequestError } from "@/lib/request"
import type {
  CreateAccountingTransactionRequest,
  CreateAccountingTransactionResponse,
} from "@/types/accounting"

type AccountingEntryContextValue = {
  openAccountingEntry: () => void
  openAccountingEntryForLedgers: (ledgerIds: string[]) => void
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
  const [initialLedgerIds, setInitialLedgerIds] = useState<string[] | null>(null)
  const { trigger: createTransaction } = useSWRMutation<
    CreateAccountingTransactionResponse,
    RequestError,
    string,
    CreateAccountingTransactionRequest
  >("/api/accounting/transactions/create", fetcher.post, {
    onSuccess: async () => {
      await Promise.all([
        mutate((key) => typeof key === "string" && key.startsWith("/api/home/day?")),
        mutate((key) => typeof key === "string" && key.startsWith("/api/accounting/overview?")),
        mutate((key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/list?")),
        mutate(
          (key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/detail?")
        ),
      ])
    },
  })

  function beginAccountingEntry(ledgerIds: string[] | null) {
    setInitialLedgerIds(ledgerIds)
    setFormSessionId((current) => current + 1)
    setOpen(true)
  }

  function openAccountingEntry() {
    beginAccountingEntry(null)
  }

  function openAccountingEntryForLedgers(ledgerIds: string[]) {
    beginAccountingEntry(ledgerIds)
  }

  async function handleSubmit(input: CreateAccountingTransactionRequest) {
    await createTransaction(input)
  }

  return (
    <AccountingEntryContext.Provider value={{ openAccountingEntry, openAccountingEntryForLedgers }}>
      {children}
      <AccountingEntryDrawer
        open={open}
        formSessionId={formSessionId}
        initialLedgerIds={initialLedgerIds}
        onOpenChange={setOpen}
        onSubmit={handleSubmit}
      />
    </AccountingEntryContext.Provider>
  )
}
