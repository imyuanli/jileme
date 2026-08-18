"use client"

import { useState } from "react"
import Link from "next/link"
import { format } from "date-fns"
import { BookOpen, Plus, Users, WalletCards } from "lucide-react"
import useSWR, { mutate as mutateCache } from "swr"
import useSWRMutation from "swr/mutation"

import { AppHeader } from "@/components/app/app-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { fetcher, RequestError } from "@/lib/request"
import type {
  AccountingLedgerRole,
  AccountingLedgerSummary,
  CreateLedgerRequest,
  CreateLedgerResponse,
} from "@/types/accounting-ledgers"

const money = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  minimumFractionDigits: 2,
})

const roleLabels: Record<AccountingLedgerRole, string> = {
  owner: "所有者",
  editor: "可记账",
  viewer: "只读",
}

export function AccountingLedgersPage() {
  const [createOpen, setCreateOpen] = useState(false)
  const [createName, setCreateName] = useState("")
  const [createError, setCreateError] = useState("")
  const month = format(new Date(), "yyyy-MM")
  const { data, error, isLoading, mutate } = useSWR<AccountingLedgerSummary[]>(
    `/api/accounting/ledgers/list?month=${month}`,
    fetcher.get
  )
  const { trigger: createLedger, isMutating: isCreating } = useSWRMutation<
    CreateLedgerResponse,
    RequestError,
    string,
    CreateLedgerRequest
  >("/api/accounting/ledgers/create", fetcher.post, {
    throwOnError: false,
    onSuccess: async () => {
      setCreateName("")
      setCreateOpen(false)
      await Promise.all([mutate(), mutateCache("/api/accounting/ledgers/options")])
    },
    onError: (createFailure) => {
      setCreateError(createFailure.message)
    },
  })

  function openCreateDialog() {
    setCreateError("")
    setCreateOpen(true)
  }

  async function handleCreate() {
    const name = createName.trim()
    if (!name || name.length > 40) {
      setCreateError("账本名称需要 1 至 40 个字")
      return
    }
    setCreateError("")
    await createLedger({ name })
  }

  return (
    <div className="min-h-full">
      <AppHeader
        title="账本"
        backLabel="返回"
        action={
          <Button type="button" variant="ghost" className="min-h-11" onClick={openCreateDialog}>
            <Plus aria-hidden="true" />
            新建
          </Button>
        }
      />

      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-4 pb-24 sm:p-6 lg:p-8">
        {error ? (
          <p className="border border-destructive bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error.message}
          </p>
        ) : null}

        {isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="正在读取账本">
            <Skeleton className="h-40" />
            <Skeleton className="h-40" />
          </div>
        ) : data?.length ? (
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="全部账本">
            {data.map((ledger) => (
              <Link
                key={ledger.id}
                href={`/accounting/ledgers/${ledger.id}`}
                className="group border border-border bg-card p-4 shadow-xs transition-[transform,box-shadow,background-color] hover:-translate-y-0.5 hover:bg-muted/20 hover:shadow-sm focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center bg-primary/10 text-primary">
                    <BookOpen className="size-4" aria-hidden="true" />
                  </span>
                  <h2 className="min-w-0 flex-1 truncate font-semibold">{ledger.name}</h2>
                  <Badge variant="outline">{roleLabels[ledger.role]}</Badge>
                </div>

                <div className="mt-4 grid grid-cols-2 border-y border-border py-3 text-sm tabular-nums">
                  <div className="min-w-0 border-r border-border pr-3">
                    <p className="text-xs text-muted-foreground">本月支出</p>
                    <p className="mt-1 truncate font-semibold">
                      {money.format(ledger.expenseCents / 100)}
                    </p>
                  </div>
                  <div className="min-w-0 pl-3">
                    <p className="text-xs text-muted-foreground">本月收入</p>
                    <p className="mt-1 truncate font-semibold">
                      {money.format(ledger.incomeCents / 100)}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <WalletCards className="size-3.5" aria-hidden="true" />
                    {ledger.transactionCount} 笔账单
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Users className="size-3.5" aria-hidden="true" />
                    {ledger.memberCount} 位成员
                  </span>
                </div>
              </Link>
            ))}
          </section>
        ) : (
          <Empty className="min-h-56 border border-dashed border-border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <BookOpen />
              </EmptyMedia>
              <EmptyTitle>还没有账本</EmptyTitle>
            </EmptyHeader>
            <p className="max-w-sm text-center text-sm text-muted-foreground">
              日常记账不需要先创建账本。需要家庭共记或专题归档时，再建一个就好。
            </p>
          </Empty>
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新建账本</DialogTitle>
            <DialogDescription>账本用于归类和多人共记，不会搬走你的原始账单。</DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="ledger-name">账本名称</FieldLabel>
            <Input
              id="ledger-name"
              value={createName}
              onChange={(event) => setCreateName(event.target.value)}
              maxLength={40}
              placeholder="例如：我们的家"
              autoFocus
            />
            {createError ? <FieldError>{createError}</FieldError> : null}
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              取消
            </Button>
            <Button type="button" onClick={handleCreate} disabled={isCreating}>
              {isCreating ? "创建中" : "创建"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
