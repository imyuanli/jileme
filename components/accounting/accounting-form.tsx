"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { format, parseISO } from "date-fns"
import { CheckIcon, ChevronDown, LibraryBig } from "lucide-react"
import { Controller, useForm, useWatch } from "react-hook-form"
import useSWR from "swr"
import * as z from "zod"

import { DatePicker } from "@/components/date-picker"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { ACCOUNTING_CATEGORIES, ACCOUNTING_CATEGORY_CODES } from "@/lib/constants/accounting"
import { fetcher, RequestError } from "@/lib/request"
import { cn } from "@/lib/utils"
import type {
  AccountingTransaction,
  AccountingType,
  CreateAccountingTransactionRequest,
} from "@/types/accounting"
import type { AccountingLedgerOption } from "@/types/accounting-ledgers"

const accountingFormSchema = z
  .object({
    type: z.enum(["expense", "income"]),
    amount: z
      .string()
      .trim()
      .min(1, "请输入金额")
      .regex(/^\d+(\.\d{1,2})?$/, "金额最多保留两位小数")
      .refine((value) => Number(value) > 0, "金额必须大于 0")
      .refine((value) => Number(value) <= 999999999.99, "金额超出可记录范围"),
    category: z.string().min(1, "请选择收支分类"),
    occurredOn: z.date({ error: "请选择正确的记账日期" }),
    note: z.string().trim().max(200, "备注最多 200 个字"),
  })
  .superRefine((values, context) => {
    if (!ACCOUNTING_CATEGORY_CODES[values.type].has(values.category)) {
      context.addIssue({
        code: "custom",
        path: ["category"],
        message: "请选择正确的收支分类",
      })
    }
  })

type AccountingFormValues = z.infer<typeof accountingFormSchema>

type AccountingFormProps = {
  initialLedgerIds: string[]
  transaction: AccountingTransaction | null
  onSubmit: (input: CreateAccountingTransactionRequest) => Promise<void>
  onSuccess?: () => void
}

function createDefaultOccurredOn() {
  return new Date()
}

function isAccountingType(value: unknown): value is AccountingType {
  return value === "expense" || value === "income"
}

export function AccountingForm({
  initialLedgerIds,
  transaction,
  onSubmit,
  onSuccess,
}: AccountingFormProps) {
  const { data: ledgerOptions, isLoading: ledgerOptionsLoading } = useSWR<AccountingLedgerOption[]>(
    "/api/accounting/ledgers/options",
    fetcher.get
  )
  const [selectedLedgerIds, setSelectedLedgerIds] = useState<string[]>(initialLedgerIds)
  const [ledgerPanelOpen, setLedgerPanelOpen] = useState(false)
  const form = useForm<AccountingFormValues>({
    resolver: zodResolver(accountingFormSchema),
    defaultValues: {
      type: transaction?.type ?? "expense",
      amount: transaction ? (transaction.amountCents / 100).toFixed(2) : "",
      category: transaction?.category ?? ACCOUNTING_CATEGORIES.expense[0].code,
      occurredOn: transaction ? parseISO(transaction.occurredOn) : createDefaultOccurredOn(),
      note: transaction?.note ?? "",
    },
  })

  const type = useWatch({ control: form.control, name: "type" })
  const categories = ACCOUNTING_CATEGORIES[type]
  const writableLedgers = ledgerOptions?.filter((ledger) => ledger.writable) ?? []
  const selectedLedgers = writableLedgers.filter((ledger) => selectedLedgerIds.includes(ledger.id))
  const selectedLedgerLabel =
    selectedLedgers.length === 0
      ? "未选择账本"
      : selectedLedgers.length === 1
        ? selectedLedgers[0].name
        : `${selectedLedgers[0].name} 等 ${selectedLedgers.length} 个账本`

  async function handleSubmit(values: AccountingFormValues) {
    form.clearErrors("root")

    try {
      await onSubmit({
        type: values.type,
        category: values.category,
        amountCents: Math.round(Number(values.amount) * 100),
        note: values.note,
        occurredOn: format(values.occurredOn, "yyyy-MM-dd"),
        ledgerSelection: { mode: "explicit", ledgerIds: selectedLedgerIds },
      })
      onSuccess?.()
    } catch (error) {
      form.setError("root", {
        message:
          error instanceof RequestError || error instanceof Error
            ? error.message
            : "保存失败，请稍后再试",
      })
    }
  }

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)}>
      <FieldGroup className="gap-5">
        <Controller
          name="amount"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid} className="gap-2">
              <FieldLabel htmlFor="accounting-amount">交易金额</FieldLabel>
              <InputGroup className="h-16 bg-card">
                <InputGroupAddon className="pl-4">
                  <InputGroupText className="text-xl font-semibold text-foreground">
                    ¥
                  </InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  {...field}
                  id="accounting-amount"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  max="999999999.99"
                  step="0.01"
                  placeholder="0.00"
                  autoFocus
                  required
                  aria-invalid={fieldState.invalid}
                  className="h-full text-3xl font-semibold tabular-nums md:text-4xl"
                />
              </InputGroup>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="type"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid} className="gap-2">
              <FieldLabel id="accounting-type-label" className="sr-only">
                收支类型
              </FieldLabel>
              <ToggleGroup
                value={[field.value]}
                onValueChange={(values) => {
                  const nextType = values[0]
                  if (!isAccountingType(nextType)) return

                  field.onChange(nextType)
                  form.setValue("category", ACCOUNTING_CATEGORIES[nextType][0].code, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }}
                spacing={0}
                variant="outline"
                className="flex w-full"
                aria-labelledby="accounting-type-label"
              >
                <ToggleGroupItem
                  value="expense"
                  className="flex-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                >
                  支出
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="income"
                  className="flex-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                >
                  收入
                </ToggleGroupItem>
              </ToggleGroup>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="category"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid} className="gap-2">
              <FieldLabel id="accounting-category-label">分类</FieldLabel>
              <ToggleGroup
                value={[field.value]}
                onValueChange={(values) => {
                  const nextCategory = values[0]
                  if (nextCategory) field.onChange(nextCategory)
                }}
                variant="outline"
                className="grid max-h-52 w-full grid-cols-4 items-stretch gap-2 overflow-y-auto p-1 sm:grid-cols-5"
                aria-labelledby="accounting-category-label"
              >
                {categories.map((item) => {
                  const Icon = item.icon

                  return (
                    <ToggleGroupItem
                      key={item.code}
                      value={item.code}
                      className="h-16 min-w-0 flex-col gap-1 px-1 text-xs data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                    >
                      <Icon className="size-5" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </ToggleGroupItem>
                  )
                })}
              </ToggleGroup>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="note"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid} className="gap-2">
              <FieldLabel htmlFor="accounting-note">备注</FieldLabel>
              <Textarea
                {...field}
                id="accounting-note"
                rows={2}
                maxLength={200}
                placeholder="写点什么，也可以留空"
                aria-invalid={fieldState.invalid}
                className="resize-none"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <div className="grid gap-3 border-t border-border pt-5 sm:grid-cols-2">
          <Controller
            name="occurredOn"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid} className="gap-2">
                <FieldLabel htmlFor="accounting-date">日期</FieldLabel>
                <DatePicker
                  id="accounting-date"
                  value={field.value}
                  onChange={field.onChange}
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />

          <Field className="gap-2">
            <FieldLabel id="accounting-ledgers-label">账本</FieldLabel>
            <Button
              type="button"
              variant="outline"
              className="w-full justify-between"
              onClick={() => setLedgerPanelOpen((open) => !open)}
              aria-labelledby="accounting-ledgers-label accounting-ledgers-value"
              aria-expanded={ledgerPanelOpen}
            >
              <span id="accounting-ledgers-value" className="min-w-0 truncate">
                {ledgerOptionsLoading ? "正在读取账本…" : selectedLedgerLabel}
              </span>
              <ChevronDown
                className={cn("transition-transform", ledgerPanelOpen && "rotate-180")}
                aria-hidden="true"
              />
            </Button>
          </Field>

          {ledgerPanelOpen ? (
            <div className="sm:col-span-2">
              {ledgerOptionsLoading ? (
                <p className="border border-dashed border-border px-3 py-3 text-sm text-muted-foreground">
                  正在读取账本…
                </p>
              ) : writableLedgers.length === 0 ? (
                <div className="flex items-center gap-2 border border-dashed border-border px-3 py-3 text-sm text-muted-foreground">
                  <LibraryBig className="size-4" aria-hidden="true" />
                  还没有可加入的账本，这笔账会保留在明细里
                </div>
              ) : (
                <div className="grid gap-1 border border-border bg-muted/20 p-2 sm:grid-cols-2">
                  {writableLedgers.map((ledger) => {
                    const checked = selectedLedgerIds.includes(ledger.id)

                    return (
                      <label
                        key={ledger.id}
                        className="flex min-h-11 items-center gap-3 px-2 text-sm hover:bg-muted"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(nextChecked) =>
                            setSelectedLedgerIds((current) =>
                              nextChecked
                                ? [...new Set([...current, ledger.id])]
                                : current.filter((id) => id !== ledger.id)
                            )
                          }
                        />
                        <span className="min-w-0 flex-1 truncate">{ledger.name}</span>
                      </label>
                    )
                  })}
                </div>
              )}
              <p className="mt-2 text-xs text-muted-foreground">
                可同时加入多个账本；不选择时只会出现在你的明细中。
              </p>
            </div>
          ) : null}
        </div>

        {form.formState.errors.root?.message ? (
          <FieldError>{form.formState.errors.root.message}</FieldError>
        ) : null}

        <Button type="submit" size="lg" disabled={form.formState.isSubmitting} className="w-full">
          {form.formState.isSubmitting ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <CheckIcon data-icon="inline-start" />
          )}
          {form.formState.isSubmitting ? "保存中" : transaction ? "保存修改" : "保存"}
        </Button>
      </FieldGroup>
    </form>
  )
}
