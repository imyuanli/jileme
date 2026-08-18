"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { addMonths, format, parseISO, subMonths } from "date-fns"
import { zhCN } from "date-fns/locale"
import useSWR, { mutate as mutateCache } from "swr"
import useSWRMutation from "swr/mutation"
import {
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  LogOut,
  Plus,
  Settings2,
  Users,
} from "lucide-react"

import { AppHeader } from "@/components/app/app-header"
import { useAccountingEntry } from "@/components/accounting/accounting-entry-provider"
import { AccountingTransactionActions } from "@/components/accounting/accounting-transaction-actions"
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
  RemoveLedgerMemberRequest,
  RemoveLedgerMemberResponse,
  RemoveLedgerTransactionRequest,
  RemoveLedgerTransactionResponse,
} from "@/types/accounting-ledgers"

const money = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  minimumFractionDigits: 2,
})

export function AccountingLedgerDetail({ ledgerId }: { ledgerId: string }) {
  const router = useRouter()
  const { openAccountingEntryForLedgers } = useAccountingEntry()
  const [monthDate, setMonthDate] = useState(() => new Date())
  const [removing, setRemoving] = useState<AccountingLedgerTransaction | null>(null)
  const [removeMessage, setRemoveMessage] = useState("")
  const [exitOpen, setExitOpen] = useState(false)
  const [exitMessage, setExitMessage] = useState("")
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
  const { trigger: exitLedger, isMutating: isExiting } = useSWRMutation<
    RemoveLedgerMemberResponse,
    RequestError,
    string,
    RemoveLedgerMemberRequest
  >("/api/accounting/ledgers/members/remove", fetcher.post, {
    throwOnError: false,
    onSuccess: async () => {
      await Promise.all([
        mutateCache(
          (key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/list?")
        ),
        mutateCache("/api/accounting/ledgers/options"),
      ])
      router.replace("/accounting/ledgers")
    },
    onError: (exitError) => setExitMessage(exitError.message),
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

  async function handleExit() {
    setExitMessage("")
    await exitLedger({ ledgerId })
  }

  if (error) {
    return (
      <div className="min-h-full">
        <AppHeader title="账本" backLabel="返回账本" />
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-3xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error.message}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-full">
      <AppHeader
        title={data?.name ?? "账本"}
        backLabel="返回账本"
        action={
          data?.role === "owner" ? (
            <Button
              variant="ghost"
              size="icon-lg"
              className="size-11"
              render={<Link href={`/accounting/ledgers/${ledgerId}/settings`} />}
              aria-label="账本设置"
              title="账本设置"
            >
              <Settings2 aria-hidden="true" />
            </Button>
          ) : undefined
        }
      />

      <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 p-4 sm:p-6 lg:p-8">
        <section className="flex min-h-11 items-center justify-between gap-3" aria-label="账本操作">
          <p className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
            <Users className="size-4" aria-hidden="true" />
            {data?.memberCount ?? 0} 位成员
          </p>
          <div className="flex items-center gap-2">
            {data?.role === "editor" ? (
              <Button type="button" variant="outline" onClick={() => setExitOpen(true)}>
                <LogOut data-icon="inline-start" />
                退出账本
              </Button>
            ) : null}
            <Button type="button" onClick={() => openAccountingEntryForLedgers([ledgerId])}>
              <Plus />
              记一笔
            </Button>
          </div>
        </section>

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
            <span className="text-xs text-muted-foreground">
              {data?.transactions.length ?? 0} 笔
            </span>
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
              <Button type="button" onClick={() => openAccountingEntryForLedgers([ledgerId])}>
                <Plus />
                记下第一笔
              </Button>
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
                            <AccountingTransactionActions
                              transaction={transaction}
                              onRemoveFromLedger={() => setRemoving(transaction)}
                            />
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

        <AlertDialog open={exitOpen} onOpenChange={setExitOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>退出“{data?.name}”？</AlertDialogTitle>
              <AlertDialogDescription>
                退出后你将无法继续查看这个账本；你创建的原始账单仍会保留。
              </AlertDialogDescription>
              {exitMessage ? <p className="text-sm text-destructive">{exitMessage}</p> : null}
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>取消</AlertDialogCancel>
              <AlertDialogAction onClick={handleExit} disabled={isExiting}>
                {isExiting ? "退出中" : "确认退出"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  )
}
