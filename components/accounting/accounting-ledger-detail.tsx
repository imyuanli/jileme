"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { addMonths, format, parseISO, subMonths } from "date-fns"
import { zhCN } from "date-fns/locale"
import useSWR, { mutate as mutateCache } from "swr"
import useSWRMutation from "swr/mutation"
import { CircleDollarSign, Ellipsis, LogOut, Plus } from "lucide-react"

import { AccountingBudget } from "@/components/accounting/accounting-budget"
import { useAccountingEntry } from "@/components/accounting/accounting-entry-provider"
import { AccountingLedgerMemberAvatars } from "@/components/accounting/accounting-ledger-member-avatars"
import { AccountingMonthlySummary } from "@/components/accounting/accounting-monthly-summary"
import { AccountingTransactionActions } from "@/components/accounting/accounting-transaction-actions"
import { AppPageShell } from "@/components/app/app-page-shell"
import { Alert, AlertDescription } from "@/components/ui/alert"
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
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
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
  const currentMonth = format(new Date(), "yyyy-MM")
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
      <AppPageShell
        title="账本"
        backLabel="返回账本"
        breadcrumbs={[{ label: "账本", href: "/accounting/ledgers" }, { label: "当前账本" }]}
      >
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      </AppPageShell>
    )
  }

  return (
    <>
      <AppPageShell
        title={data?.name ?? "账本"}
        backLabel="返回账本"
        breadcrumbs={[
          { label: "账本", href: "/accounting/ledgers" },
          { label: data?.name ?? "当前账本" },
        ]}
        mobileAction={
          data?.role === "owner" ? (
            <Button
              variant="ghost"
              size="icon"
              render={<Link href={`/accounting/ledgers/${ledgerId}/settings`} />}
              aria-label="账本设置"
              title="账本设置"
            >
              <Ellipsis aria-hidden="true" />
            </Button>
          ) : undefined
        }
        desktopActions={
          <>
            <AccountingLedgerMemberAvatars
              members={data?.members ?? []}
              loading={isLoading && !data}
            />
            {data?.role === "editor" ? (
              <Button type="button" variant="outline" onClick={() => setExitOpen(true)}>
                <LogOut data-icon="inline-start" />
                退出账本
              </Button>
            ) : null}
            {data?.role === "owner" ? (
              <Button
                variant="outline"
                render={<Link href={`/accounting/ledgers/${ledgerId}/settings`} />}
              >
                <Ellipsis data-icon="inline-start" />
                设置
              </Button>
            ) : null}
            {data ? (
              <Button type="button" onClick={() => openAccountingEntryForLedgers([ledgerId])}>
                <Plus data-icon="inline-start" />
                记一笔
              </Button>
            ) : null}
          </>
        }
      >
        <section
          className="flex flex-wrap items-center justify-between gap-3 lg:hidden"
          aria-label="账本操作"
        >
          <AccountingLedgerMemberAvatars
            members={data?.members ?? []}
            loading={isLoading && !data}
          />
          <div className="ml-auto flex items-center gap-2">
            {data?.role === "editor" ? (
              <Button type="button" variant="outline" onClick={() => setExitOpen(true)}>
                <LogOut data-icon="inline-start" />
                退出账本
              </Button>
            ) : null}
            <Button type="button" onClick={() => openAccountingEntryForLedgers([ledgerId])}>
              <Plus data-icon="inline-start" />
              记一笔
            </Button>
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(20rem,24rem)_minmax(0,1fr)] lg:items-start">
          <section className="lg:sticky lg:top-6" aria-label="账本月度概览">
            <AccountingMonthlySummary
              monthDate={monthDate}
              incomeCents={data?.incomeCents ?? 0}
              expenseCents={data?.expenseCents ?? 0}
              onPreviousMonth={() => setMonthDate((date) => subMonths(date, 1))}
              onNextMonth={() => setMonthDate((date) => addMonths(date, 1))}
              budgetLoading={month === currentMonth && (isLoading || !data)}
              budgetContent={
                month === currentMonth && data ? (
                  <AccountingBudget
                    compact
                    readOnly
                    budget={data.budget}
                    ledgerId={ledgerId}
                    onChanged={mutate}
                  />
                ) : undefined
              }
            />
          </section>

          <Card aria-labelledby="ledger-transactions-title">
            <CardHeader>
              <CardTitle id="ledger-transactions-title">账本明细</CardTitle>
              <CardDescription>从账本移除不会删除原始账单。</CardDescription>
              <CardAction>
                <span className="text-sm text-muted-foreground">
                  {data?.transactions.length ?? 0} 笔
                </span>
              </CardAction>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="grid gap-3">
                  <Skeleton className="h-16" />
                  <Skeleton className="h-16" />
                </div>
              ) : transactionGroups.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <CircleDollarSign />
                    </EmptyMedia>
                    <EmptyTitle>这个月还没有账单</EmptyTitle>
                  </EmptyHeader>
                  <Button type="button" onClick={() => openAccountingEntryForLedgers([ledgerId])}>
                    <Plus data-icon="inline-start" />
                    记下第一笔
                  </Button>
                </Empty>
              ) : (
                <div className="grid gap-6">
                  {transactionGroups.map(([dateKey, transactions]) => (
                    <section key={dateKey}>
                      <h3 className="mb-3 font-medium">
                        {format(parseISO(dateKey), "M月d日 EEEE", { locale: zhCN })}
                      </h3>
                      <ItemGroup>
                        {transactions.map((transaction) => {
                          const category =
                            getAccountingCategory(transaction.type, transaction.category) ??
                            ACCOUNTING_CATEGORIES[transaction.type][0]
                          const Icon = category.icon

                          return (
                            <Item key={transaction.id} variant="outline">
                              <ItemMedia variant="icon">
                                <Icon aria-hidden="true" />
                              </ItemMedia>
                              <ItemContent>
                                <ItemTitle>{category.label}</ItemTitle>
                                <ItemDescription>
                                  {transaction.note ||
                                    (transaction.createdByCurrentUser ? "由我记录" : "成员记录")}
                                </ItemDescription>
                              </ItemContent>
                              <ItemActions>
                                <span className="font-medium tabular-nums">
                                  {transaction.type === "expense" ? "-" : "+"}
                                  {money.format(transaction.amountCents / 100)}
                                </span>
                                {transaction.canRemoveFromLedger ? (
                                  <AccountingTransactionActions
                                    transaction={transaction}
                                    onRemoveFromLedger={() => setRemoving(transaction)}
                                  />
                                ) : null}
                              </ItemActions>
                            </Item>
                          )
                        })}
                      </ItemGroup>
                    </section>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </AppPageShell>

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
    </>
  )
}
