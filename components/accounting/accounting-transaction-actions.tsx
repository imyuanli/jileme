"use client"

import { useState } from "react"
import { BookPlus, MoreHorizontal, Pencil, Trash2, Unlink } from "lucide-react"
import { mutate } from "swr"
import useSWRMutation from "swr/mutation"

import { useAccountingEntry } from "@/components/accounting/accounting-entry-provider"
import { AccountingTransactionLedgers } from "@/components/accounting/accounting-transaction-ledgers"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { fetcher, RequestError } from "@/lib/request"
import type {
  AccountingTransaction,
  DeleteAccountingTransactionRequest,
  DeleteAccountingTransactionResponse,
} from "@/types/accounting"

type AccountingTransactionActionsProps = {
  transaction: AccountingTransaction
  onRemoveFromLedger?: () => void
}

export function AccountingTransactionActions({
  transaction,
  onRemoveFromLedger,
}: AccountingTransactionActionsProps) {
  const { openAccountingEntryForEdit } = useAccountingEntry()
  const [ledgerDialogOpen, setLedgerDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteMessage, setDeleteMessage] = useState("")
  const { trigger: deleteTransaction, isMutating: isDeleting } = useSWRMutation<
    DeleteAccountingTransactionResponse,
    RequestError,
    string,
    DeleteAccountingTransactionRequest
  >("/api/accounting/transactions/delete", fetcher.post, {
    throwOnError: false,
    onSuccess: async () => {
      await Promise.all([
        mutate((key) => typeof key === "string" && key.startsWith("/api/home/day?")),
        mutate((key) => typeof key === "string" && key.startsWith("/api/accounting/overview?")),
        mutate((key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/list?")),
        mutate(
          (key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/detail?")
        ),
      ])
      setDeleteDialogOpen(false)
    },
    onError: (deleteError) => setDeleteMessage(deleteError.message),
  })

  async function handleDelete() {
    setDeleteMessage("")
    await deleteTransaction({ transactionId: transaction.id })
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="账单操作"
              title="账单操作"
            />
          }
        >
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => openAccountingEntryForEdit(transaction)}>
              <Pencil />
              编辑账单
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setLedgerDialogOpen(true)}>
              <BookPlus />
              调整账本
            </DropdownMenuItem>
            {onRemoveFromLedger ? (
              <DropdownMenuItem onClick={onRemoveFromLedger}>
                <Unlink />
                移出当前账本
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
              <Trash2 />
              删除原始账单
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      {ledgerDialogOpen ? (
        <AccountingTransactionLedgers
          transaction={transaction}
          open
          onOpenChange={setLedgerDialogOpen}
          showTrigger={false}
        />
      ) : null}

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除这笔原始账单？</AlertDialogTitle>
            <AlertDialogDescription>
              删除后，这笔账会从你的明细及所有关联账本中消失，且无法恢复。
            </AlertDialogDescription>
            {deleteMessage ? <p className="text-sm text-destructive">{deleteMessage}</p> : null}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? "删除中" : "确认删除"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
