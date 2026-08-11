"use client"

import { type FormEvent, useState } from "react"
import { CalendarClock, Check, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { AccountingType, CreateAccountingTransactionInput } from "@/lib/api/accounting"
import { ACCOUNTING_CATEGORIES } from "@/lib/constants/accounting"
import { RequestError } from "@/lib/request"

type AccountingFormProps = {
  onSubmit: (input: CreateAccountingTransactionInput) => Promise<void>
  onSuccess?: () => void
}

export function AccountingForm({ onSubmit, onSuccess }: AccountingFormProps) {
  const [type, setType] = useState<AccountingType>("expense")
  const [category, setCategory] = useState(ACCOUNTING_CATEGORIES.expense[0].code)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState("")
  const [occurredAt, setOccurredAt] = useState(() => {
    const now = new Date()
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  })

  const categories = ACCOUNTING_CATEGORIES[type]
  const selectedCategory = categories.find((item) => item.code === category) ?? categories[0]
  const SelectedCategoryIcon = selectedCategory.icon

  function handleTypeChange(value: unknown[]) {
    const nextType = value[0]
    if (nextType !== "expense" && nextType !== "income") return

    setType(nextType)
    setCategory(ACCOUNTING_CATEGORIES[nextType][0].code)
  }

  function handleCategoryChange(value: unknown) {
    if (typeof value === "string" && categories.some((item) => item.code === value)) {
      setCategory(value)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const amount = Number(formData.get("amount"))

    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage("请输入正确的金额")
      return
    }

    setPending(true)
    setMessage("")

    try {
      await onSubmit({
        type,
        category,
        amountCents: Math.round(amount * 100),
        note: String(formData.get("note") ?? ""),
        occurredAt: new Date(occurredAt).toISOString(),
      })
      onSuccess?.()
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

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto px-4 py-5">
        <div className="flex flex-col gap-5">
          <ToggleGroup
            value={[type]}
            onValueChange={handleTypeChange}
            spacing={0}
            variant="outline"
            className="flex w-full bg-background"
            aria-label="收支类型"
          >
            <ToggleGroupItem value="expense" className="h-10 flex-1">
              支出
            </ToggleGroupItem>
            <ToggleGroupItem value="income" className="h-10 flex-1">
              收入
            </ToggleGroupItem>
          </ToggleGroup>

          <Field>
            <FieldLabel htmlFor="accounting-amount">金额</FieldLabel>
            <div className="relative">
              <span className="absolute inset-y-0 left-3 flex items-center text-xl font-semibold">
                ¥
              </span>
              <Input
                id="accounting-amount"
                name="amount"
                type="number"
                inputMode="decimal"
                min="0.01"
                max="999999999.99"
                step="0.01"
                placeholder="0.00"
                autoFocus
                required
                className="h-14 pl-9 text-2xl font-semibold tabular-nums shadow-none md:text-2xl"
              />
            </div>
          </Field>

          <Field>
            <FieldLabel htmlFor="accounting-category">分类</FieldLabel>
            <Select value={category} onValueChange={handleCategoryChange}>
              <SelectTrigger id="accounting-category" className="h-11 w-full shadow-none">
                <SelectValue>
                  <SelectedCategoryIcon className="size-4" aria-hidden="true" />
                  {selectedCategory.label}
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="start">
                {categories.map((item) => {
                  const Icon = item.icon

                  return (
                    <SelectItem key={item.code} value={item.code}>
                      <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
                      {item.label}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel htmlFor="accounting-time">时间</FieldLabel>
            <div className="relative">
              <CalendarClock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="accounting-time"
                type="datetime-local"
                value={occurredAt}
                onChange={(event) => setOccurredAt(event.target.value)}
                required
                className="h-11 pl-9 shadow-none"
              />
            </div>
          </Field>

          <Field>
            <FieldLabel htmlFor="accounting-note">备注</FieldLabel>
            <Input
              id="accounting-note"
              name="note"
              maxLength={200}
              placeholder="可不填"
              className="h-11 shadow-none"
            />
          </Field>

          {message ? <FieldError>{message}</FieldError> : null}
        </div>
      </div>

      <div className="shrink-0 border-t border-border bg-background p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <Button type="submit" size="lg" disabled={pending} className="h-12 w-full">
          {pending ? <Loader2 className="animate-spin" /> : <Check />}
          {pending ? "保存中" : "保存"}
        </Button>
      </div>
    </form>
  )
}
