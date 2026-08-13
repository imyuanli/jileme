"use client"

import { useMemo, useState } from "react"
import { addMonths, format, parseISO, subMonths } from "date-fns"
import { zhCN } from "date-fns/locale"
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Plus,
  ReceiptText,
} from "lucide-react"
import { useRouter } from "next/navigation"

import { AccountingEntryDrawer } from "@/components/accounting/accounting-entry-drawer"
import { AccountingLimits } from "@/components/accounting/accounting-limits"
import { Button } from "@/components/ui/button"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { useAccounting } from "@/hooks/use-accounting"
import type { AccountingTransaction } from "@/lib/api/accounting"
import { ACCOUNTING_CATEGORIES, getAccountingCategory } from "@/lib/constants/accounting"
import { cn } from "@/lib/utils"

const money = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  minimumFractionDigits: 2,
})

export function AccountingDashboard() {
  const router = useRouter()
  const [monthDate, setMonthDate] = useState(() => new Date())
  const [formOpen, setFormOpen] = useState(false)
  const month = format(monthDate, "yyyy-MM")
  const { data, error, isLoading, addTransaction, saveLimit, deleteLimit } = useAccounting(month)

  const transactionGroups = useMemo(() => {
    const groups = new Map<string, AccountingTransaction[]>()

    for (const transaction of data?.transactions ?? []) {
      const current = groups.get(transaction.occurredOn) ?? []
      current.push(transaction)
      groups.set(transaction.occurredOn, current)
    }

    return [...groups.entries()]
  }, [data?.transactions])

  function handleBack() {
    if (window.history.length > 1) {
      router.back()
      return
    }

    router.push("/modules")
  }

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-lg">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between p-4 sm:p-6">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleBack}
            aria-label="返回"
            title="返回"
          >
            <ArrowLeft />
          </Button>
          <h1 className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-base font-semibold">
            记账
          </h1>
          <Button type="button" size="icon" onClick={() => setFormOpen(true)} aria-label="记一笔">
            <Plus />
          </Button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-3 pb-12 sm:px-6 sm:py-5 lg:grid lg:grid-cols-[minmax(20rem,24rem)_minmax(0,1fr)] lg:items-start lg:gap-6">
        {error ? (
          <div className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive lg:col-span-2">
            {error.message}
          </div>
        ) : null}

        {!error ? (
          <>
            <section className="flex flex-col gap-4 lg:sticky lg:top-24" aria-label="记账概览">
              <section aria-labelledby="monthly-summary-title">
                <div className="mb-2 flex h-10 items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setMonthDate((date) => subMonths(date, 1))}
                    aria-label="上个月"
                    title="上个月"
                  >
                    <ChevronLeft />
                  </Button>
                  <h2 id="monthly-summary-title" className="text-base font-semibold">
                    {format(monthDate, "yyyy年M月", { locale: zhCN })}
                  </h2>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setMonthDate((date) => addMonths(date, 1))}
                    aria-label="下个月"
                    title="下个月"
                  >
                    <ChevronRight />
                  </Button>
                </div>

                <div className="grid grid-cols-3 rounded-lg bg-muted/60 px-2 py-3">
                  <div className="min-w-0 px-2">
                    <p className="text-[11px] text-muted-foreground">支出</p>
                    <p className="mt-0.5 truncate text-sm font-semibold tabular-nums sm:text-base">
                      {money.format((data?.expenseCents ?? 0) / 100)}
                    </p>
                  </div>
                  <div className="min-w-0 border-x border-border px-3">
                    <p className="text-[11px] text-muted-foreground">收入</p>
                    <p className="mt-0.5 truncate text-sm font-semibold tabular-nums sm:text-base">
                      {money.format((data?.incomeCents ?? 0) / 100)}
                    </p>
                  </div>
                  <div className="min-w-0 px-3">
                    <p className="text-[11px] text-muted-foreground">结余</p>
                    <p className="mt-0.5 truncate text-sm font-semibold tabular-nums sm:text-base">
                      {money.format(((data?.incomeCents ?? 0) - (data?.expenseCents ?? 0)) / 100)}
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-lg border border-border bg-card p-4 shadow-xs">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <ReceiptText className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-semibold">先记一笔今天的花费</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      输入金额、选择分类，备注可以先不填。保存后会同步到首页时间线。
                    </p>
                  </div>
                </div>
                <Button type="button" className="mt-4 w-full" onClick={() => setFormOpen(true)}>
                  <Plus />
                  记一笔
                </Button>
              </section>

              {isLoading || !data ? (
                <Skeleton className="h-24 w-full" />
              ) : (
                <AccountingLimits limits={data.limits} onSave={saveLimit} onDelete={deleteLimit} />
              )}
            </section>

            <section aria-labelledby="transaction-list-title" className="min-w-0">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 id="transaction-list-title" className="text-base font-semibold">
                    收支明细
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    记录越及时，月底越清楚。
                  </p>
                </div>
                <span className="text-xs text-muted-foreground">
                  {data?.transactions.length ?? 0} 笔
                </span>
              </div>

              {isLoading ? (
                <div className="flex flex-col gap-3">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : transactionGroups.length === 0 ? (
                <Empty className="min-h-64 rounded-lg border border-dashed border-border p-6">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <CircleDollarSign />
                    </EmptyMedia>
                    <EmptyTitle className="text-base">本月还没有账单</EmptyTitle>
                  </EmptyHeader>
                  <Button type="button" onClick={() => setFormOpen(true)}>
                    <Plus />
                    记下第一笔
                  </Button>
                </Empty>
              ) : (
                <div className="flex flex-col gap-6">
                  {transactionGroups.map(([dateKey, transactions]) => {
                    const dailyExpense = transactions
                      .filter((transaction) => transaction.type === "expense")
                      .reduce((total, transaction) => total + transaction.amountCents, 0)

                    return (
                      <div key={dateKey}>
                        <div className="mb-2 flex items-baseline justify-between gap-3">
                          <h3 className="text-sm font-medium">
                            {format(parseISO(dateKey), "M月d日 EEEE", { locale: zhCN })}
                          </h3>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            支出 {money.format(dailyExpense / 100)}
                          </span>
                        </div>

                        <div className="divide-y divide-border rounded-lg border border-border bg-card px-3">
                          {transactions.map((transaction) => {
                            const category =
                              getAccountingCategory(transaction.type, transaction.category) ??
                              ACCOUNTING_CATEGORIES[transaction.type][0]
                            const Icon = category?.icon ?? CircleDollarSign
                            const income = transaction.type === "income"

                            return (
                              <article
                                key={transaction.id}
                                className="flex min-h-16 items-center gap-3 py-3"
                              >
                                <span
                                  className={cn(
                                    "flex size-10 shrink-0 items-center justify-center rounded-md",
                                    income
                                      ? "bg-secondary text-secondary-foreground"
                                      : "bg-primary/10 text-primary"
                                  )}
                                >
                                  <Icon className="size-5" aria-hidden="true" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-medium">
                                    {transaction.note || category?.label || "其它"}
                                  </p>
                                  <p className="mt-0.5 text-xs text-muted-foreground">
                                    {format(parseISO(transaction.occurredAt), "HH:mm")} · {category?.label}
                                  </p>
                                </div>
                                <div
                                  className={cn(
                                    "flex shrink-0 items-center gap-1 text-sm font-semibold tabular-nums",
                                    income ? "text-foreground" : "text-primary"
                                  )}
                                >
                                  {income ? (
                                    <ArrowDownLeft className="size-3.5" />
                                  ) : (
                                    <ArrowUpRight className="size-3.5" />
                                  )}
                                  {income ? "+" : "-"}
                                  {money.format(transaction.amountCents / 100)}
                                </div>
                              </article>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          </>
        ) : null}
      </main>

      <AccountingEntryDrawer open={formOpen} onOpenChange={setFormOpen} onSubmit={addTransaction} />
    </div>
  )
}
