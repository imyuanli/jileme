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
} from "lucide-react"
import { useRouter } from "next/navigation"

import { AccountingForm } from "@/components/accounting/accounting-form"
import { AccountingLimits } from "@/components/accounting/accounting-limits"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { useAccounting } from "@/hooks/use-accounting"
import type { AccountingTransaction } from "@/lib/api/accounting"
import { ACCOUNTING_CATEGORIES } from "@/lib/constants/accounting"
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
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between p-4 sm:p-6">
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
          <h1 className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-base font-semibold">
            记账
          </h1>
          <Button type="button" size="icon" onClick={() => setFormOpen(true)}>
            <Plus />
          </Button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-3 pb-12 sm:px-6 sm:py-4">
        {error ? (
          <div className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error.message}
          </div>
        ) : null}

        {!error ? (
          <>
            <section aria-labelledby="monthly-summary-title">
              <div className="mb-2 flex h-11 items-center justify-between gap-3">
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

              <div className="flex rounded-lg bg-muted/60 px-2 py-3">
                <div className="min-w-0 flex-1 px-2">
                  <p className="text-[11px] text-muted-foreground">支出</p>
                  <p className="mt-0.5 truncate text-sm font-semibold tabular-nums sm:text-base">
                    {money.format((data?.expenseCents ?? 0) / 100)}
                  </p>
                </div>
                <div className="min-w-0 flex-1 border-x border-border px-3">
                  <p className="text-[11px] text-muted-foreground">收入</p>
                  <p className="mt-0.5 truncate text-sm font-semibold tabular-nums sm:text-base">
                    {money.format((data?.incomeCents ?? 0) / 100)}
                  </p>
                </div>
                <div className="min-w-0 flex-1 px-3">
                  <p className="text-[11px] text-muted-foreground">结余</p>
                  <p className="mt-0.5 truncate text-sm font-semibold tabular-nums sm:text-base">
                    {money.format(((data?.incomeCents ?? 0) - (data?.expenseCents ?? 0)) / 100)}
                  </p>
                </div>
              </div>
            </section>

            {isLoading || !data ? (
              <Skeleton className="h-36 w-full" />
            ) : (
              <AccountingLimits limits={data.limits} onSave={saveLimit} onDelete={deleteLimit} />
            )}

            <section aria-labelledby="transaction-list-title">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 id="transaction-list-title" className="text-base font-semibold">
                  收支明细
                </h2>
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
                <Empty className="min-h-40 p-6">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <CircleDollarSign />
                    </EmptyMedia>
                    <EmptyTitle className="text-base">本月还没有账单</EmptyTitle>
                  </EmptyHeader>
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

                        <div className="divide-y divide-border border-y border-border">
                          {transactions.map((transaction) => {
                            const category = ACCOUNTING_CATEGORIES[transaction.type].find(
                              (item) => item.code === transaction.category
                            )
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
                                    {format(parseISO(transaction.occurredAt), "HH:mm")} ·{" "}
                                    {category?.label}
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

      <Drawer open={formOpen} onOpenChange={setFormOpen} showSwipeHandle>
        <DrawerContent className="mx-auto max-w-xl [--drawer-height:calc(100dvh-1rem)] sm:[--drawer-height:38rem]">
          <DrawerHeader className="border-b border-border p-4 text-left">
            <DrawerTitle className="text-lg">记一笔</DrawerTitle>
            <DrawerDescription className="sr-only">新增一条收入或支出记录</DrawerDescription>
          </DrawerHeader>
          <AccountingForm onSubmit={addTransaction} onSuccess={() => setFormOpen(false)} />
        </DrawerContent>
      </Drawer>
    </div>
  )
}
