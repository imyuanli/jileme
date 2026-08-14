"use client"

import { createContext, type ReactNode, useContext, useState } from "react"
import { mutate } from "swr"

import { AccountingEntryDrawer } from "@/components/accounting/accounting-entry-drawer"
import type { CreateAccountingTransactionInput } from "@/lib/api/accounting"
import { createAccountingTransaction } from "@/lib/api/accounting"

type AccountingEntryContextValue = {
  openAccountingEntry: () => void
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

  function openAccountingEntry() {
    setFormSessionId((current) => current + 1)
    setOpen(true)
  }

  async function handleSubmit(input: CreateAccountingTransactionInput) {
    await createAccountingTransaction(input)
    await Promise.all([
      mutate((key) => typeof key === "string" && key.startsWith("/api/timeline?")),
      mutate((key) => typeof key === "string" && key.startsWith("/api/accounting?")),
    ])
  }

  return (
    <AccountingEntryContext.Provider value={{ openAccountingEntry }}>
      {children}
      <AccountingEntryDrawer
        open={open}
        formSessionId={formSessionId}
        onOpenChange={setOpen}
        onSubmit={handleSubmit}
      />
    </AccountingEntryContext.Provider>
  )
}
