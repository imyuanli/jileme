"use client"

import { type FormEvent, useState } from "react"
import { Loader2, Pencil, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type {
  AccountingLimitStatus,
  AccountingPeriod,
  SetAccountingLimitInput,
} from "@/lib/api/accounting"
import { ACCOUNTING_PERIODS } from "@/lib/constants/accounting"
import { RequestError } from "@/lib/request"

type AccountingLimitsProps = {
  limits: AccountingLimitStatus[]
  onSave: (input: SetAccountingLimitInput) => Promise<void>
  onDelete: (input: Pick<SetAccountingLimitInput, "period" | "periodStart">) => Promise<void>
}

const money = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function AccountingLimits({ limits, onSave, onDelete }: AccountingLimitsProps) {
  const [activePeriod, setActivePeriod] = useState<AccountingPeriod>("month")
  const [editing, setEditing] = useState<AccountingLimitStatus | null>(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState("")
  const activeLimit = limits.find((limit) => limit.period === activePeriod) ?? limits[0]
  const periodLabel =
    ACCOUNTING_PERIODS.find((period) => period.value === activeLimit?.period)?.label ?? "当前"
  const exceededCents = activeLimit?.amountCents
    ? Math.max(0, activeLimit.spentCents - activeLimit.amountCents)
    : 0
  const remainingCents = activeLimit?.amountCents
    ? Math.max(0, activeLimit.amountCents - activeLimit.spentCents)
    : 0
  const percentage = activeLimit?.amountCents
    ? Math.min(100, (activeLimit.spentCents / activeLimit.amountCents) * 100)
    : 0

  function handlePeriodChange(value: unknown[]) {
    const period = value[0]
    if (period === "day" || period === "week" || period === "month") {
      setActivePeriod(period)
    }
  }

  function openEditor() {
    if (!activeLimit) return
    setEditing(activeLimit)
    setMessage("")
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing) return

    const amount = Number(new FormData(event.currentTarget).get("limit"))
    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage("请输入正确的额度")
      return
    }

    setPending(true)
    setMessage("")
    try {
      await onSave({
        period: editing.period,
        periodStart: editing.periodStart,
        amountCents: Math.round(amount * 100),
      })
      setEditing(null)
    } catch (error) {
      setMessage(
        error instanceof RequestError || error instanceof Error
          ? error.message
          : "保存失败，请稍后再试"
      )
    } finally {
      setPending(false)
    }
  }

  async function handleDelete() {
    if (!editing) return

    setPending(true)
    setMessage("")
    try {
      await onDelete(editing)
      setEditing(null)
    } catch (error) {
      setMessage(
        error instanceof RequestError || error instanceof Error
          ? error.message
          : "删除失败，请稍后再试"
      )
    } finally {
      setPending(false)
    }
  }

  if (!activeLimit) return null

  return (
    <section className="rounded-lg bg-muted/60 p-3" aria-labelledby="current-limit-title">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id="current-limit-title" className="text-sm font-semibold">
            当前额度
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {activeLimit.amountCents
              ? exceededCents > 0
                ? `${periodLabel}已超出`
                : `${periodLabel}还可以花`
              : `${periodLabel}已支出`}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <p className="text-lg font-semibold tabular-nums">
            {money.format(
              (activeLimit.amountCents
                ? exceededCents > 0
                  ? exceededCents
                  : remainingCents
                : activeLimit.spentCents) / 100
            )}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={openEditor}
            aria-label={`设置${periodLabel}额度`}
            title={`设置${periodLabel}额度`}
          >
            <Pencil />
          </Button>
        </div>
      </div>

      <ToggleGroup
        value={[activePeriod]}
        onValueChange={handlePeriodChange}
        spacing={0}
        variant="outline"
        className="mt-2 flex w-full bg-background"
        aria-label="额度周期"
      >
        {ACCOUNTING_PERIODS.map((period) => (
          <ToggleGroupItem key={period.value} value={period.value} className="h-7 flex-1 text-xs">
            {period.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div className="mt-2">
        <Progress value={percentage} aria-label={`${periodLabel}额度使用进度`} />
        <div className="mt-1.5 flex items-center justify-between gap-3 text-xs text-muted-foreground tabular-nums">
          <span>已支出 {money.format(activeLimit.spentCents / 100)}</span>
          <span>
            {activeLimit.amountCents
              ? `额度 ${money.format(activeLimit.amountCents / 100)}`
              : "设置后查看剩余"}
          </span>
        </div>
      </div>

      <Drawer
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        showSwipeHandle
      >
        <DrawerContent className="mx-auto max-w-xl">
          <DrawerHeader className="border-b border-border p-4 text-left">
            <DrawerTitle>设置{periodLabel}额度</DrawerTitle>
            <DrawerDescription className="sr-only">设置当前周期最大支出</DrawerDescription>
          </DrawerHeader>

          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 overflow-y-auto px-4 py-6">
              <Field>
                <FieldLabel htmlFor="accounting-limit">最大支出</FieldLabel>
                <div className="relative">
                  <span className="absolute inset-y-0 left-3 flex items-center font-semibold">
                    ¥
                  </span>
                  <Input
                    key={`${editing?.period}-${editing?.amountCents}`}
                    id="accounting-limit"
                    name="limit"
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    max="999999999.99"
                    step="0.01"
                    defaultValue={editing?.amountCents ? editing.amountCents / 100 : ""}
                    placeholder="例如 3000"
                    autoFocus
                    required
                    className="h-12 pl-8 text-lg tabular-nums shadow-none"
                  />
                </div>
              </Field>
              {message ? <FieldError className="mt-3">{message}</FieldError> : null}
            </div>

            <DrawerFooter className="grid grid-cols-[auto_1fr] gap-2 border-t border-border bg-background p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              {editing?.amountCents ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="icon-lg"
                  onClick={handleDelete}
                  disabled={pending}
                  aria-label="删除额度"
                  title="删除额度"
                >
                  <Trash2 />
                </Button>
              ) : (
                <DrawerClose render={<Button type="button" variant="outline" />}>取消</DrawerClose>
              )}
              <Button type="submit" size="lg" disabled={pending}>
                {pending ? <Loader2 className="animate-spin" /> : null}
                {pending ? "保存中" : "保存额度"}
              </Button>
            </DrawerFooter>
          </form>
        </DrawerContent>
      </Drawer>
    </section>
  )
}
