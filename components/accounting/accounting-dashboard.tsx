"use client"

import { useMemo, useState } from "react"
import { addMonths, format, parseISO, subMonths } from "date-fns"
import { zhCN } from "date-fns/locale"
import useSWR from "swr"
import { CircleDollarSign, Plus } from "lucide-react"
import { AccountingBudget } from "@/components/accounting/accounting-budget"
import { useAccountingEntry } from "@/components/accounting/accounting-entry-provider"
import { AccountingMonthlySummary } from "@/components/accounting/accounting-monthly-summary"
import { AccountingTransactionActions } from "@/components/accounting/accounting-transaction-actions"
import { Alert, AlertDescription } from "@/components/ui/alert"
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
import { fetcher } from "@/lib/request"
import type { AccountingOverview, AccountingTransaction } from "@/types/accounting"

const money = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  minimumFractionDigits: 2,
})

export function AccountingDashboard() {
  const { openAccountingEntry } = useAccountingEntry()
  const [monthDate, setMonthDate] = useState(() => new Date())
  const month = format(monthDate, "yyyy-MM")
  const currentMonth = format(new Date(), "yyyy-MM")
  const { data, error, isLoading, mutate } = useSWR<AccountingOverview>(
    `/api/accounting/overview?month=${month}`,
    fetcher.get
  )
  const transactionGroups = useMemo(() => {
    const groups = new Map<string, AccountingTransaction[]>()

    for (const transaction of data?.transactions ?? []) {
      const current = groups.get(transaction.occurredOn) ?? []
      current.push(transaction)
      groups.set(transaction.occurredOn, current)
    }

    return [...groups.entries()]
  }, [data?.transactions])

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(20rem,24rem)_minmax(0,1fr)] lg:items-start">
      {error ? (
        <Alert variant="destructive" className="lg:col-span-2">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {!error ? (
        <>
          <section
            id="budget"
            className="flex scroll-mt-6 flex-col gap-6 lg:sticky lg:top-6"
            aria-label="明细概况"
          >
            <Card className="hidden lg:flex">
              <CardHeader>
                <CardTitle>快速记账</CardTitle>
                <CardDescription>输入金额、选择分类，备注可以先不填。</CardDescription>
              </CardHeader>
              <CardContent>
                <Button type="button" className="w-full" onClick={openAccountingEntry}>
                  <Plus data-icon="inline-start" />
                  记一笔
                </Button>
              </CardContent>
            </Card>

            <AccountingMonthlySummary
              monthDate={monthDate}
              incomeCents={data?.incomeCents ?? 0}
              expenseCents={data?.expenseCents ?? 0}
              onPreviousMonth={() => setMonthDate((date) => subMonths(date, 1))}
              onNextMonth={() => setMonthDate((date) => addMonths(date, 1))}
              budgetLoading={month === currentMonth && (isLoading || !data)}
              budgetContent={
                month === currentMonth && data ? (
                  <AccountingBudget compact budget={data.budget} onChanged={mutate} />
                ) : undefined
              }
            />
          </section>

          <Card
            id="ledger"
            aria-labelledby="transaction-list-title"
            className="min-w-0 scroll-mt-6"
          >
            <CardHeader>
              <CardTitle id="transaction-list-title">收支明细</CardTitle>
              <CardDescription>记录越及时，月底越清楚。</CardDescription>
              <CardAction>
                <span className="text-sm text-muted-foreground">
                  {data?.transactions.length ?? 0} 笔
                </span>
              </CardAction>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex flex-col gap-3">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : transactionGroups.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <CircleDollarSign />
                    </EmptyMedia>
                    <EmptyTitle>本月还没有账单</EmptyTitle>
                  </EmptyHeader>
                  <Button type="button" onClick={openAccountingEntry}>
                    <Plus data-icon="inline-start" />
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
                        <div className="mb-3 flex items-baseline justify-between gap-3">
                          <h3 className="font-medium">
                            {format(parseISO(dateKey), "M月d日 EEEE", { locale: zhCN })}
                          </h3>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            支出 {money.format(dailyExpense / 100)}
                          </span>
                        </div>

                        <ItemGroup>
                          {transactions.map((transaction) => {
                            const category =
                              getAccountingCategory(transaction.type, transaction.category) ??
                              ACCOUNTING_CATEGORIES[transaction.type][0]
                            const Icon = category?.icon ?? CircleDollarSign
                            const income = transaction.type === "income"

                            return (
                              <Item key={transaction.id} variant="outline">
                                <ItemMedia variant="icon">
                                  <Icon aria-hidden="true" />
                                </ItemMedia>
                                <ItemContent>
                                  <ItemTitle>
                                    {transaction.note || category?.label || "其它"}
                                  </ItemTitle>
                                  <ItemDescription>
                                    {category?.label}
                                    {transaction.ledgerAssignments.length
                                      ? ` · ${transaction.ledgerAssignments.map((ledger) => ledger.name).join("、")}`
                                      : " · 未加入账本"}
                                  </ItemDescription>
                                </ItemContent>
                                <ItemActions>
                                  <span className="font-medium tabular-nums">
                                    {income ? "+" : "-"}
                                    {money.format(transaction.amountCents / 100)}
                                  </span>
                                  <AccountingTransactionActions transaction={transaction} />
                                </ItemActions>
                              </Item>
                            )
                          })}
                        </ItemGroup>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  )
}
