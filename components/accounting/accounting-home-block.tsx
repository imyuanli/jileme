"use client"

import Link from "next/link"
import { ChevronRightIcon, CircleDollarSignIcon, PlusIcon } from "lucide-react"

import { useAccountingEntry } from "@/components/accounting/accounting-entry-provider"
import { Button } from "@/components/ui/button"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import type { AccountingHomeBlock as AccountingHomeBlockData } from "@/lib/api/home"
import { getAccountingCategory } from "@/lib/constants/accounting"

const money = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  minimumFractionDigits: 2,
})

export function AccountingHomeBlock({ block }: { block: AccountingHomeBlockData }) {
  const { openAccountingEntry } = useAccountingEntry()
  const titleId = `${block.id}-title`

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4 py-5">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
            <CircleDollarSignIcon aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 id={titleId} className="font-medium">
              记账
            </h3>
            <p className="text-xs text-muted-foreground">{block.transactionCount} 笔记录</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={openAccountingEntry}
            aria-label="记一笔"
            title="记一笔"
          >
            <PlusIcon />
          </Button>
          <Button variant="ghost" size="sm" render={<Link href="/accounting" />}>
            查看全部
            <ChevronRightIcon data-icon="inline-end" />
          </Button>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground tabular-nums">
        <span>
          支出{" "}
          <strong className="font-medium text-foreground">
            {money.format(block.expenseCents / 100)}
          </strong>
        </span>
        <span>
          收入{" "}
          <strong className="font-medium text-foreground">
            {money.format(block.incomeCents / 100)}
          </strong>
        </span>
      </div>

      <ItemGroup>
        {block.transactions.map((transaction) => {
          const category = getAccountingCategory(transaction.type, transaction.category)
          const Icon = category?.icon ?? CircleDollarSignIcon
          const income = transaction.type === "income"

          return (
            <Item key={transaction.id} size="sm">
              <ItemMedia variant="icon" className="text-foreground">
                <Icon aria-hidden="true" />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{transaction.note || category?.label || "其它"}</ItemTitle>
                <ItemDescription>{category?.label || "其它"}</ItemDescription>
              </ItemContent>
              <ItemActions className="shrink-0 font-medium text-foreground tabular-nums">
                {income ? "+" : "-"}
                {money.format(transaction.amountCents / 100)}
              </ItemActions>
            </Item>
          )
        })}
      </ItemGroup>
    </section>
  )
}
