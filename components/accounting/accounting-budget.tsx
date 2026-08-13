"use client"

import { type FormEvent, useId, useState } from "react"
import { Loader2, MoreHorizontal } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type {
  AccountingBudgetStatus,
  AccountingPeriod,
  SetAccountingBudgetInput,
} from "@/lib/api/accounting"
import { ACCOUNTING_PERIODS } from "@/lib/constants/accounting"
import { RequestError } from "@/lib/request"
import { cn } from "@/lib/utils"

type AccountingBudgetProps = {
  budget: AccountingBudgetStatus | null
  onSave: (input: SetAccountingBudgetInput) => Promise<void>
  onRemove: () => Promise<void>
  compact?: boolean
}

const money = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

const periodCopy: Record<
  AccountingPeriod,
  { budgetLabel: string; fieldLabel: string; periodLabel: string }
> = {
  day: { budgetLabel: "今日预算", fieldLabel: "每日最大支出", periodLabel: "每日" },
  week: { budgetLabel: "本周预算", fieldLabel: "每周最大支出", periodLabel: "每周" },
  month: { budgetLabel: "本月预算", fieldLabel: "每月最大支出", periodLabel: "每月" },
}

export function AccountingBudget({
  budget,
  onSave,
  onRemove,
  compact = false,
}: AccountingBudgetProps) {
  const titleId = useId()
  const inputId = useId()
  const [open, setOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [draftPeriod, setDraftPeriod] = useState<AccountingPeriod>(budget?.period ?? "month")
  const [saving, setSaving] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [saveMessage, setSaveMessage] = useState("")
  const [removeMessage, setRemoveMessage] = useState("")
  const busy = saving || removing
  const copy = periodCopy[budget?.period ?? "month"]
  const draftCopy = periodCopy[draftPeriod]
  const remainingCents = budget ? Math.max(0, budget.amountCents - budget.spentCents) : 0
  const exceededCents = budget ? Math.max(0, budget.spentCents - budget.amountCents) : 0
  const percentage = budget ? Math.min(100, (budget.spentCents / budget.amountCents) * 100) : 0

  function openEditor() {
    setDraftPeriod(budget?.period ?? "month")
    setSaveMessage("")
    setRemoveMessage("")
    setOpen(true)
  }

  function handlePeriodChange(value: unknown[]) {
    const period = value[0]
    if (period !== "day" && period !== "week" && period !== "month") return

    setDraftPeriod(period)
    setSaveMessage("")
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const amount = Number(new FormData(event.currentTarget).get("budget"))
    if (!Number.isFinite(amount) || amount <= 0) {
      setSaveMessage("请输入正确的额度")
      return
    }

    setSaving(true)
    setSaveMessage("")
    setRemoveMessage("")
    try {
      await onSave({
        period: draftPeriod,
        amountCents: Math.round(amount * 100),
      })
      setOpen(false)
    } catch (error) {
      setSaveMessage(
        error instanceof RequestError || error instanceof Error
          ? error.message
          : "保存失败，请稍后再试"
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleRemove() {
    setRemoving(true)
    setRemoveMessage("")
    try {
      await onRemove()
      setConfirmOpen(false)
      setOpen(false)
    } catch (error) {
      setRemoveMessage(
        error instanceof RequestError || error instanceof Error
          ? error.message
          : "关闭失败，请稍后再试"
      )
      setConfirmOpen(false)
    } finally {
      setRemoving(false)
    }
  }

  const summary = budget ? (
    <div
      className={cn(
        "min-w-0",
        compact ? "mt-3 border-t border-border pt-3" : "rounded-lg bg-muted/60 p-3"
      )}
      aria-labelledby={titleId}
    >
      <div className="flex min-w-0 items-center gap-2">
        <h2 id={titleId} className="min-w-0 flex-1 truncate text-sm font-semibold tabular-nums">
          {copy.budgetLabel}
          {exceededCents > 0 ? "超支" : "剩余"}{" "}
          <span className={cn(exceededCents > 0 && "text-destructive")}>
            {money.format((exceededCents > 0 ? exceededCents : remainingCents) / 100)}
          </span>
        </h2>
        <Button type="button" variant="ghost" size="sm" className="shrink-0" onClick={openEditor}>
          设置额度
        </Button>
      </div>
      <Progress className="mt-2" value={percentage} aria-label={`${copy.budgetLabel}使用进度`} />
      <div className="mt-1.5 flex items-center justify-between gap-3 text-xs text-muted-foreground tabular-nums">
        <span className="truncate">已支出 {money.format(budget.spentCents / 100)}</span>
        <span className="shrink-0">额度 {money.format(budget.amountCents / 100)}</span>
      </div>
    </div>
  ) : (
    <div
      className={cn(
        "flex justify-center",
        compact ? "mt-3 border-t border-border pt-3" : "rounded-lg bg-muted/60 p-3"
      )}
    >
      <Button type="button" variant="ghost" size="sm" onClick={openEditor}>
        设置预算
      </Button>
    </div>
  )

  return (
    <>
      {summary}

      <Drawer open={open} onOpenChange={(nextOpen) => !busy && setOpen(nextOpen)} showSwipeHandle>
        <DrawerContent className="mx-auto max-w-xl">
          <DrawerHeader className="relative border-b border-border p-4 text-left">
            <DrawerTitle>设置额度</DrawerTitle>
            <DrawerDescription className="sr-only">设置当前使用的预算周期和额度</DrawerDescription>
            {budget ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="absolute top-3 right-4"
                      aria-label="预算操作"
                      title="预算操作"
                      disabled={busy}
                    />
                  }
                >
                  <MoreHorizontal aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <DropdownMenuItem variant="destructive" onClick={() => setConfirmOpen(true)}>
                    关闭当前预算
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </DrawerHeader>

          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 overflow-y-auto px-4 py-6">
              <Field>
                <FieldLabel>预算周期</FieldLabel>
                <ToggleGroup
                  value={[draftPeriod]}
                  onValueChange={handlePeriodChange}
                  disabled={busy}
                  spacing={0}
                  variant="outline"
                  className="flex w-full"
                  aria-label="预算周期"
                >
                  {ACCOUNTING_PERIODS.map((period) => (
                    <ToggleGroupItem key={period.value} value={period.value} className="flex-1">
                      {periodCopy[period.value].periodLabel}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </Field>

              <Field className="mt-5">
                <FieldLabel htmlFor={inputId}>{draftCopy.fieldLabel}</FieldLabel>
                <div className="relative">
                  <span className="absolute inset-y-0 left-3 flex items-center font-semibold">
                    ¥
                  </span>
                  <Input
                    key={`${draftPeriod}-${budget?.period}-${budget?.amountCents}`}
                    id={inputId}
                    name="budget"
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    max="999999999.99"
                    step="0.01"
                    defaultValue={
                      budget?.period === draftPeriod && budget.amountCents
                        ? budget.amountCents / 100
                        : ""
                    }
                    placeholder="例如 3000"
                    autoFocus
                    required
                    disabled={busy}
                    className="h-12 pl-8 text-lg tabular-nums shadow-none"
                  />
                </div>
              </Field>
              {saveMessage ? <FieldError className="mt-3">{saveMessage}</FieldError> : null}
              {removeMessage ? <FieldError className="mt-3">{removeMessage}</FieldError> : null}
            </div>

            <DrawerFooter className="grid grid-cols-[auto_1fr] gap-2 border-t border-border bg-background p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <DrawerClose
                render={<Button type="button" variant="outline" size="lg" disabled={busy} />}
              >
                取消
              </DrawerClose>
              <Button type="submit" size="lg" disabled={busy}>
                {saving ? <Loader2 className="animate-spin" /> : null}
                {saving ? "保存中" : "保存额度"}
              </Button>
            </DrawerFooter>
          </form>
        </DrawerContent>
      </Drawer>

      <Dialog open={confirmOpen} onOpenChange={(nextOpen) => !removing && setConfirmOpen(nextOpen)}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>关闭预算？</DialogTitle>
            <DialogDescription>关闭后将不再显示预算进度，你可以随时重新设置。</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" disabled={removing} />}>
              取消
            </DialogClose>
            <Button type="button" variant="destructive" onClick={handleRemove} disabled={removing}>
              {removing ? <Loader2 className="animate-spin" /> : null}
              {removing ? "关闭中" : "确认关闭"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
