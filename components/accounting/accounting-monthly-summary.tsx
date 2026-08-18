"use client"

import type { ReactNode } from "react"
import { format } from "date-fns"
import { zhCN } from "date-fns/locale"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

const money = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  minimumFractionDigits: 2,
})

type AccountingMonthlySummaryProps = {
  monthDate: Date
  incomeCents: number
  expenseCents: number
  onPreviousMonth: () => void
  onNextMonth: () => void
  budgetContent?: ReactNode
  budgetLoading?: boolean
}

export function AccountingMonthlySummary({
  monthDate,
  incomeCents,
  expenseCents,
  onPreviousMonth,
  onNextMonth,
  budgetContent,
  budgetLoading = false,
}: AccountingMonthlySummaryProps) {
  const balanceCents = incomeCents - expenseCents

  return (
    <Card aria-labelledby="monthly-summary-title">
      <CardHeader>
        <CardTitle id="monthly-summary-title">
          {format(monthDate, "yyyy年M月", { locale: zhCN })}
        </CardTitle>
        <CardDescription>月度概览</CardDescription>
        <CardAction>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onPreviousMonth}
              aria-label="上个月"
              title="上个月"
            >
              <ChevronLeft />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onNextMonth}
              aria-label="下个月"
              title="下个月"
            >
              <ChevronRight />
            </Button>
          </div>
        </CardAction>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-4">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">结余</p>
            <p className="truncate font-medium tabular-nums">{money.format(balanceCents / 100)}</p>
          </div>
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">支出</p>
            <p className="truncate font-medium tabular-nums">{money.format(expenseCents / 100)}</p>
          </div>
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">收入</p>
            <p className="truncate font-medium tabular-nums">{money.format(incomeCents / 100)}</p>
          </div>
        </div>

        {budgetLoading ? <Skeleton className="h-24 w-full" /> : budgetContent}
      </CardContent>
    </Card>
  )
}
