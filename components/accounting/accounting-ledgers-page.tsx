"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { format } from "date-fns"
import { BookOpen, Check, Plus, Users, WalletCards } from "lucide-react"
import useSWR, { mutate as mutateCache } from "swr"
import useSWRMutation from "swr/mutation"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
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
  UpdateQuickLedgerDefaultsRequest,
  UpdateQuickLedgerDefaultsResponse,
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
  const [defaultsMessage, setDefaultsMessage] = useState("")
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
  const { trigger: updateQuickDefaults, isMutating: isUpdatingQuickDefaults } = useSWRMutation<
    UpdateQuickLedgerDefaultsResponse,
    RequestError,
    string,
    UpdateQuickLedgerDefaultsRequest
  >("/api/accounting/ledgers/quick-defaults/update", fetcher.post, {
    throwOnError: false,
    onSuccess: async () => {
      setDraftDefaults(null)
      setDefaultsMessage("快速记账默认选择已保存")
      await Promise.all([mutate(), mutateCache("/api/accounting/ledgers/options")])
    },
    onError: (saveError) => {
      setDefaultsMessage(saveError.message)
    },
  })
  const quickDefaultIds = useMemo(
    () => data?.filter((ledger) => ledger.isQuickDefault).map((ledger) => ledger.id) ?? [],
    [data]
  )
  const [draftDefaults, setDraftDefaults] = useState<string[] | null>(null)
  const selectedDefaults = draftDefaults ?? quickDefaultIds
  const writableLedgers = data?.filter((ledger) => ledger.role !== "viewer") ?? []

  async function handleCreate() {
    const name = createName.trim()
    if (!name || name.length > 40) {
      setCreateError("账本名称需要 1 至 40 个字")
      return
    }
    setCreateError("")
    await createLedger({ name })
  }

  async function handleSaveDefaults() {
    setDefaultsMessage("")
    await updateQuickDefaults({ ledgerIds: selectedDefaults })
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 pb-16 lg:pb-0">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">账本</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            把同一笔账放进家庭、旅行或任何共同账本，不影响个人明细。
          </p>
        </div>
        <Button type="button" onClick={() => setCreateOpen(true)}>
          <Plus />
          新建账本
        </Button>
      </header>

      {error ? (
        <p className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error.message}
        </p>
      ) : null}

      {writableLedgers.length > 0 ? (
        <Card size="sm">
          <CardHeader>
            <CardTitle>快速记账默认加入</CardTitle>
            <p className="text-sm text-muted-foreground">
              可多选，也可以全部不选。这里只决定外层“+”默认勾选哪些账本。
            </p>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {writableLedgers.map((ledger) => {
                const checked = selectedDefaults.includes(ledger.id)
                return (
                  <label
                    key={ledger.id}
                    className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(nextChecked) =>
                        setDraftDefaults(
                          nextChecked
                            ? [...new Set([...selectedDefaults, ledger.id])]
                            : selectedDefaults.filter((id) => id !== ledger.id)
                        )
                      }
                    />
                    {ledger.name}
                  </label>
                )
              })}
            </div>
            {draftDefaults ? (
              <Button type="button" onClick={handleSaveDefaults} disabled={isUpdatingQuickDefaults}>
                <Check />
                {isUpdatingQuickDefaults ? "保存中" : "保存默认选择"}
              </Button>
            ) : null}
            {defaultsMessage ? (
              <p className="text-xs text-muted-foreground">{defaultsMessage}</p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      ) : data?.length ? (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="全部账本">
          {data.map((ledger) => (
            <Link
              key={ledger.id}
              href={`/accounting/ledgers/${ledger.id}`}
              className="group rounded-xl bg-card p-5 shadow-xs ring-1 ring-foreground/10 transition-transform hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <BookOpen className="size-5" />
                </span>
                <span className="rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">
                  {roleLabels[ledger.role]}
                </span>
              </div>
              <h2 className="mt-5 truncate text-lg font-semibold">{ledger.name}</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm tabular-nums">
                <div>
                  <p className="text-xs text-muted-foreground">本月支出</p>
                  <p className="mt-1 font-medium">{money.format(ledger.expenseCents / 100)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">本月收入</p>
                  <p className="mt-1 font-medium">{money.format(ledger.incomeCents / 100)}</p>
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <WalletCards className="size-3.5" />
                  {ledger.transactionCount} 笔
                </span>
                <span className="flex items-center gap-1">
                  <Users className="size-3.5" />
                  {ledger.memberCount} 人
                </span>
              </div>
            </Link>
          ))}
        </section>
      ) : (
        <Empty className="min-h-72 rounded-xl border border-dashed border-border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookOpen />
            </EmptyMedia>
            <EmptyTitle>还没有账本</EmptyTitle>
          </EmptyHeader>
          <p className="max-w-sm text-center text-sm text-muted-foreground">
            日常记账不需要先创建账本。需要家庭共记或专题归档时，再建一个就好。
          </p>
          <Button type="button" onClick={() => setCreateOpen(true)}>
            <Plus />
            新建第一个账本
          </Button>
        </Empty>
      )}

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
