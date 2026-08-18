"use client"

import { useState } from "react"
import Link from "next/link"
import { format } from "date-fns"
import { BookOpen, Plus } from "lucide-react"
import useSWR, { mutate as mutateCache } from "swr"
import useSWRMutation from "swr/mutation"

import { AppPageShell } from "@/components/app/app-page-shell"
import { Alert, AlertDescription } from "@/components/ui/alert"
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
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Item, ItemContent, ItemFooter, ItemHeader, ItemTitle } from "@/components/ui/item"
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
  owner: "创建人",
  editor: "共同编辑者",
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
    <>
      <AppPageShell
        title="账本"
        backLabel="返回"
        breadcrumbs={[{ label: "账本" }]}
        mobileAction={
          <Button type="button" variant="ghost" onClick={openCreateDialog}>
            <Plus data-icon="inline-start" />
            新建
          </Button>
        }
        desktopActions={
          <Button type="button" onClick={openCreateDialog}>
            <Plus data-icon="inline-start" />
            新建
          </Button>
        }
      >
        <div className="flex flex-col gap-6">
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          ) : null}

          {isLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3" aria-label="正在读取账本">
              <Skeleton className="h-40" />
              <Skeleton className="h-40" />
            </div>
          ) : data?.length ? (
            <section className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3" aria-label="全部账本">
              {data.map((ledger) => (
                <Item
                  key={ledger.id}
                  variant="outline"
                  render={<Link href={`/accounting/ledgers/${ledger.id}`} />}
                >
                  <ItemHeader>
                    <ItemTitle>{ledger.name}</ItemTitle>
                    <Badge variant="outline">{roleLabels[ledger.role]}</Badge>
                  </ItemHeader>

                  <ItemContent>
                    <div className="grid grid-cols-2 gap-4 tabular-nums">
                      <div className="min-w-0">
                        <p className="text-sm text-muted-foreground">本月支出</p>
                        <p className="truncate font-medium">
                          {money.format(ledger.expenseCents / 100)}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm text-muted-foreground">本月收入</p>
                        <p className="truncate font-medium">
                          {money.format(ledger.incomeCents / 100)}
                        </p>
                      </div>
                    </div>
                  </ItemContent>

                  <ItemFooter>
                    <span className="text-sm text-muted-foreground">
                      {ledger.transactionCount} 笔账单
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {ledger.memberCount} 位成员
                    </span>
                  </ItemFooter>
                </Item>
              ))}
            </section>
          ) : (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <BookOpen />
                </EmptyMedia>
                <EmptyTitle>还没有账本</EmptyTitle>
                <EmptyDescription>
                  日常记账不需要先创建账本。需要家庭共记或专题归档时，再建一个就好。
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </div>
      </AppPageShell>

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
    </>
  )
}
