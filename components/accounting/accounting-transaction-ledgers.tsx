"use client"

import { useState } from "react"
import { BookPlus, Check } from "lucide-react"
import useSWR, { mutate } from "swr"
import useSWRMutation from "swr/mutation"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { fetcher, RequestError } from "@/lib/request"
import type { AccountingTransaction } from "@/types/accounting"
import type {
  AccountingLedgerOption,
  UpdateTransactionLedgersRequest,
  UpdateTransactionLedgersResponse,
} from "@/types/accounting-ledgers"

export function AccountingTransactionLedgers({
  transaction,
  open: controlledOpen,
  onOpenChange,
  showTrigger = true,
}: {
  transaction: AccountingTransaction
  open?: boolean
  onOpenChange?: (open: boolean) => void
  showTrigger?: boolean
}) {
  const [internalOpen, setInternalOpen] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    transaction.ledgerAssignments.map((ledger) => ledger.id)
  )
  const [message, setMessage] = useState("")
  const { data: options, isLoading } = useSWR<AccountingLedgerOption[]>(
    "/api/accounting/ledgers/options",
    fetcher.get
  )
  const open = controlledOpen ?? internalOpen

  function setOpen(nextOpen: boolean) {
    setInternalOpen(nextOpen)
    onOpenChange?.(nextOpen)
  }

  const { trigger: updateTransactionLedgers, isMutating: isUpdating } = useSWRMutation<
    UpdateTransactionLedgersResponse,
    RequestError,
    string,
    UpdateTransactionLedgersRequest
  >("/api/accounting/transactions/ledgers/update", fetcher.post, {
    throwOnError: false,
    onSuccess: async () => {
      await Promise.all([
        mutate((key) => typeof key === "string" && key.startsWith("/api/accounting/overview?")),
        mutate((key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/list?")),
        mutate(
          (key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/detail?")
        ),
      ])
      setOpen(false)
    },
    onError: (saveError) => {
      setMessage(saveError.message)
    },
  })

  async function handleSave() {
    setMessage("")
    const writableIds = new Set(
      options?.filter((ledger) => ledger.writable).map((ledger) => ledger.id)
    )
    await updateTransactionLedgers({
      transactionId: transaction.id,
      ledgerIds: selectedIds.filter((ledgerId) => writableIds.has(ledgerId)),
    })
  }

  return (
    <>
      {showTrigger ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => {
            setSelectedIds(transaction.ledgerAssignments.map((ledger) => ledger.id))
            setOpen(true)
          }}
          aria-label="调整账本归属"
          title="调整账本归属"
        >
          <BookPlus />
        </Button>
      ) : null}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>加入账本</DialogTitle>
            <DialogDescription>
              一笔账可以同时加入多个账本，也可以不加入任何账本。
            </DialogDescription>
          </DialogHeader>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">正在读取账本…</p>
          ) : options?.length ? (
            <div className="grid gap-2">
              {options.map((ledger) => {
                const checked = selectedIds.includes(ledger.id)
                return (
                  <label
                    key={ledger.id}
                    className="flex items-center gap-3 rounded-md border border-border p-3 text-sm"
                  >
                    <Checkbox
                      checked={checked}
                      disabled={!ledger.writable}
                      onCheckedChange={(nextChecked) =>
                        setSelectedIds((current) =>
                          nextChecked
                            ? [...new Set([...current, ledger.id])]
                            : current.filter((ledgerId) => ledgerId !== ledger.id)
                        )
                      }
                    />
                    <span className="min-w-0 flex-1 truncate">{ledger.name}</span>
                    {!ledger.writable ? (
                      <span className="text-xs text-muted-foreground">只读</span>
                    ) : null}
                  </label>
                )
              })}
            </div>
          ) : (
            <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
              还没有账本。你可以先保存这笔账，之后再创建和归类。
            </p>
          )}
          {message ? <p className="text-sm text-destructive">{message}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button type="button" onClick={handleSave} disabled={isUpdating || isLoading}>
              <Check />
              {isUpdating ? "保存中" : "保存"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
