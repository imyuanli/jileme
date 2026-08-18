"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { format } from "date-fns"
import { CheckIcon, LibraryBig } from "lucide-react"
import { useState } from "react"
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { ACCOUNTING_CATEGORIES, ACCOUNTING_CATEGORY_CODES } from "@/lib/constants/accounting"
import { fetcher, RequestError } from "@/lib/request"
import type { AccountingType, CreateAccountingTransactionRequest } from "@/types/accounting"
import type { AccountingLedgerOption } from "@/types/accounting-ledgers"
import { Textarea } from "@/components/ui/textarea"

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
  initialLedgerIds: string[] | null
  onSubmit: (input: CreateAccountingTransactionRequest) => Promise<void>
  onSuccess?: () => void
}

function createDefaultOccurredOn() {
  return new Date()
}

function isAccountingType(value: unknown): value is AccountingType {
  return value === "expense" || value === "income"
}

export function AccountingForm({ initialLedgerIds, onSubmit, onSuccess }: AccountingFormProps) {
  const { data: ledgerOptions, isLoading: ledgerOptionsLoading } = useSWR<AccountingLedgerOption[]>(
    "/api/accounting/ledgers/options",
    fetcher.get
  )
  const [selectedLedgerIds, setSelectedLedgerIds] = useState<string[] | null>(initialLedgerIds)
  const form = useForm<AccountingFormValues>({
    resolver: zodResolver(accountingFormSchema),
    defaultValues: {
      type: "expense",
      amount: "",
      category: ACCOUNTING_CATEGORIES.expense[0].code,
      occurredOn: createDefaultOccurredOn(),
      note: "",
    },
  })

  const type = useWatch({ control: form.control, name: "type" })
  const category = useWatch({ control: form.control, name: "category" })
  const categories = ACCOUNTING_CATEGORIES[type]
  const selectedCategory = categories.find((item) => item.code === category) ?? categories[0]
  const SelectedCategoryIcon = selectedCategory.icon

  async function handleSubmit(values: AccountingFormValues) {
    form.clearErrors("root")

    try {
      await onSubmit({
        type: values.type,
        category: values.category,
        amountCents: Math.round(Number(values.amount) * 100),
        note: values.note,
        occurredOn: format(values.occurredOn, "yyyy-MM-dd"),
        ledgerSelection:
          selectedLedgerIds === null
            ? { mode: "quick-defaults" }
            : { mode: "explicit", ledgerIds: selectedLedgerIds },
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
      <FieldGroup>
        <Controller
          name="type"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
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
                <ToggleGroupItem value="expense" className="flex-1">
                  支出
                </ToggleGroupItem>
                <ToggleGroupItem value="income" className="flex-1">
                  收入
                </ToggleGroupItem>
              </ToggleGroup>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="amount"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="accounting-amount">金额</FieldLabel>
              <InputGroup>
                <InputGroupAddon>
                  <InputGroupText>¥</InputGroupText>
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
                />
              </InputGroup>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="category"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="accounting-category">分类</FieldLabel>
              <Select
                name={field.name}
                value={field.value}
                onValueChange={(value) => {
                  if (typeof value === "string") field.onChange(value)
                }}
              >
                <SelectTrigger
                  id="accounting-category"
                  className="w-full"
                  aria-invalid={fieldState.invalid}
                >
                  <SelectValue>
                    <SelectedCategoryIcon aria-hidden="true" />
                    {selectedCategory.label}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent align="start">
                  <SelectGroup>
                    {categories.map((item) => {
                      const Icon = item.icon

                      return (
                        <SelectItem key={item.code} value={item.code}>
                          <Icon aria-hidden="true" />
                          {item.label}
                        </SelectItem>
                      )
                    })}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="occurredOn"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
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

        <Controller
          name="note"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="accounting-note">备注</FieldLabel>
              <Textarea
                {...field}
                id="accounting-note"
                maxLength={200}
                placeholder="可不填"
                aria-invalid={fieldState.invalid}
                className="resize-none"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Field>
          <FieldLabel>加入账本（可选）</FieldLabel>
          {ledgerOptionsLoading ? (
            <p className="text-sm text-muted-foreground">正在读取账本…</p>
          ) : (ledgerOptions?.filter((ledger) => ledger.writable).length ?? 0) === 0 ? (
            <div className="flex items-center gap-2 rounded-md border border-dashed border-border px-3 py-2 text-sm text-muted-foreground">
              <LibraryBig className="size-4" aria-hidden="true" />
              不选也可以，这笔账只会出现在明细里
            </div>
          ) : (
            <div className="grid gap-2 rounded-md border border-border p-3">
              {ledgerOptions
                ?.filter((ledger) => ledger.writable)
                .map((ledger) => {
                  const checked = (
                    selectedLedgerIds ??
                    ledgerOptions.filter((item) => item.isQuickDefault).map((item) => item.id)
                  ).includes(ledger.id)

                  return (
                    <label key={ledger.id} className="flex items-center gap-3 text-sm">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(nextChecked) => {
                          const current =
                            selectedLedgerIds ??
                            ledgerOptions
                              .filter((item) => item.isQuickDefault)
                              .map((item) => item.id)
                          setSelectedLedgerIds(
                            nextChecked
                              ? [...new Set([...current, ledger.id])]
                              : current.filter((id) => id !== ledger.id)
                          )
                        }}
                      />
                      <span className="min-w-0 flex-1 truncate">{ledger.name}</span>
                      {ledger.isQuickDefault && initialLedgerIds === null ? (
                        <span className="text-xs text-muted-foreground">快速默认</span>
                      ) : null}
                    </label>
                  )
                })}
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            同一笔账可以加入多个账本；不选择时仍会保留在你的明细中。
          </p>
        </Field>

        {form.formState.errors.root?.message ? (
          <FieldError>{form.formState.errors.root.message}</FieldError>
        ) : null}

        <Button type="submit" size="lg" disabled={form.formState.isSubmitting} className="w-full">
          {form.formState.isSubmitting ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <CheckIcon data-icon="inline-start" />
          )}
          {form.formState.isSubmitting ? "保存中" : "保存"}
        </Button>
      </FieldGroup>
    </form>
  )
}
