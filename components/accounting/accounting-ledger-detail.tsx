"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { addMonths, format, parseISO, subMonths } from "date-fns"
import { zhCN } from "date-fns/locale"
import useSWR, { mutate as mutateCache } from "swr"
import useSWRMutation from "swr/mutation"
import {
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Plus,
  Settings2,
  Trash2,
  Users,
} from "lucide-react"

import { useAccountingEntry } from "@/components/accounting/accounting-entry-provider"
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
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { ACCOUNTING_CATEGORIES, getAccountingCategory } from "@/lib/constants/accounting"
import { fetcher, RequestError } from "@/lib/request"
import type {
  AccountingLedgerDetail as AccountingLedgerDetailData,
  AccountingLedgerTransaction,
  RemoveLedgerTransactionRequest,
  RemoveLedgerTransactionResponse,
} from "@/types/accounting-ledgers"

const money = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  minimumFractionDigits: 2,
})

export function AccountingLedgerDetail({ ledgerId }: { ledgerId: string }) {
  const { openAccountingEntryForLedgers } = useAccountingEntry()
  const [monthDate, setMonthDate] = useState(() => new Date())
  const [removing, setRemoving] = useState<AccountingLedgerTransaction | null>(null)
  const [removeMessage, setRemoveMessage] = useState("")
  const month = format(monthDate, "yyyy-MM")
  const { data, error, isLoading, mutate } = useSWR<AccountingLedgerDetailData>(
    `/api/accounting/ledgers/detail?ledgerId=${ledgerId}&month=${month}`,
    fetcher.get
  )
  const { trigger: removeTransaction, isMutating: isRemovingTransaction } = useSWRMutation<
    RemoveLedgerTransactionResponse,
    RequestError,
    string,
    RemoveLedgerTransactionRequest
  >("/api/accounting/ledgers/transactions/remove", fetcher.post, {
    throwOnError: false,
    onSuccess: async () => {
      await Promise.all([
        mutate(),
        mutateCache(
          (key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/list?")
        ),
        mutateCache(
          (key) => typeof key === "string" && key.startsWith("/api/accounting/overview?")
        ),
      ])
      setRemoving(null)
    },
    onError: (removeError) => {
      setRemoveMessage(removeError.message)
    },
  })
  const transactionGroups = useMemo(() => {
    const groups = new Map<string, AccountingLedgerTransaction[]>()
    for (const transaction of data?.transactions ?? []) {
      const group = groups.get(transaction.occurredOn) ?? []
      group.push(transaction)
      groups.set(transaction.occurredOn, group)
    }
    return [...groups.entries()]
  }, [data?.transactions])

  async function handleRemove() {
    if (!removing) return
    setRemoveMessage("")
    await removeTransaction({ ledgerId, transactionId: removing.id })
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {error.message}
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 pb-16 lg:pb-0">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          <Button
            variant="ghost"
            size="icon-sm"
            render={<Link href="/accounting/ledgers" />}
            aria-label="返回账本"
          >
            <ChevronLeft />
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight">
              {data?.name ?? "账本"}
            </h1>
            <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
              <Users className="size-4" />
              {data?.memberCount ?? 0} 位成员
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {data?.role !== "viewer" ? (
            <Button type="button" onClick={() => openAccountingEntryForLedgers([ledgerId])}>
              <Plus />
              记一笔
            </Button>
          ) : null}
          <Button
            variant="outline"
            size="icon"
            render={<Link href={`/accounting/ledgers/${ledgerId}/settings`} />}
            aria-label="账本设置"
          >
            <Settings2 />
          </Button>
        </div>
      </header>

      <section className="rounded-xl bg-card p-5 shadow-xs ring-1 ring-foreground/10">
        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setMonthDate((date) => subMonths(date, 1))}
            aria-label="上个月"
          >
            <ChevronLeft />
          </Button>
          <h2 className="text-sm font-medium">{format(monthDate, "yyyy 年 M 月")}</h2>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setMonthDate((date) => addMonths(date, 1))}
            aria-label="下个月"
          >
            <ChevronRight />
          </Button>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-4 text-center tabular-nums">
          <div>
            <p className="text-xs text-muted-foreground">结余</p>
            <p className="mt-1 font-semibold">
              {money.format(((data?.incomeCents ?? 0) - (data?.expenseCents ?? 0)) / 100)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">支出</p>
            <p className="mt-1 font-semibold">{money.format((data?.expenseCents ?? 0) / 100)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">收入</p>
            <p className="mt-1 font-semibold">{money.format((data?.incomeCents ?? 0) / 100)}</p>
          </div>
        </div>
        {data?.budget ? (
          <div className="mt-5 border-t border-border pt-4">
            <div className="mb-2 flex justify-between text-xs text-muted-foreground">
              <span>预算进度</span>
              <span>
                {money.format(data.budget.spentCents / 100)} /{" "}
                {money.format(data.budget.amountCents / 100)}
              </span>
            </div>
            <Progress
              value={Math.min(100, (data.budget.spentCents / data.budget.amountCents) * 100)}
            />
          </div>
        ) : null}
      </section>

      <section aria-labelledby="ledger-transactions-title">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 id="ledger-transactions-title" className="font-semibold">
              账本明细
            </h2>
            <p className="text-xs text-muted-foreground">从账本移除不会删除原始账单。</p>
          </div>
          <span className="text-xs text-muted-foreground">{data?.transactions.length ?? 0} 笔</span>
        </div>
        {isLoading ? (
          <div className="grid gap-3">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        ) : transactionGroups.length === 0 ? (
          <Empty className="min-h-64 rounded-xl border border-dashed border-border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CircleDollarSign />
              </EmptyMedia>
              <EmptyTitle>这个月还没有账单</EmptyTitle>
            </EmptyHeader>
            {data?.role !== "viewer" ? (
              <Button type="button" onClick={() => openAccountingEntryForLedgers([ledgerId])}>
                <Plus />
                记下第一笔
              </Button>
            ) : null}
          </Empty>
        ) : (
          <div className="grid gap-5">
            {transactionGroups.map(([dateKey, transactions]) => (
              <section key={dateKey}>
                <h3 className="mb-2 text-xs font-medium text-muted-foreground">
                  {format(parseISO(dateKey), "M月d日 EEEE", { locale: zhCN })}
                </h3>
                <div className="overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-foreground/10">
                  {transactions.map((transaction) => {
                    const category =
                      getAccountingCategory(transaction.type, transaction.category) ??
                      ACCOUNTING_CATEGORIES[transaction.type][0]
                    const Icon = category.icon
                    return (
                      <article
                        key={transaction.id}
                        className="flex items-center gap-3 border-b border-border p-4 last:border-b-0"
                      >
                        <span className="flex size-9 items-center justify-center rounded-md bg-muted">
                          <Icon className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{category.label}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {transaction.note ||
                              (transaction.createdByCurrentUser ? "由我记录" : "成员记录")}
                          </p>
                        </div>
                        <p className="font-medium tabular-nums">
                          {transaction.type === "expense" ? "-" : "+"}
                          {money.format(transaction.amountCents / 100)}
                        </p>
                        {transaction.canRemoveFromLedger ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setRemoving(transaction)}
                            aria-label="从账本移除"
                          >
                            <Trash2 />
                          </Button>
                        ) : null}
                      </article>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </section>

      <AlertDialog open={Boolean(removing)} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>从账本移除这笔账？</AlertDialogTitle>
            <AlertDialogDescription>
              只会移除与“{data?.name}”的关联，原始账单仍保留在记录者的明细中。
            </AlertDialogDescription>
            {removeMessage ? <p className="text-sm text-destructive">{removeMessage}</p> : null}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleRemove} disabled={isRemovingTransaction}>
              {isRemovingTransaction ? "移除中" : "确认移除"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
