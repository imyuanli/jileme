import type { SupabaseClient } from "@supabase/supabase-js"

import type { AccountingType } from "@/lib/api/accounting"
import type { TimelineDayData, TimelineEntry } from "@/lib/api/timeline"
import { getAccountingCategoryLabel } from "@/lib/constants/accounting"

type TimelineAccountingRow = {
  id: string
  type: AccountingType
  amount_cents: number
  category: string
  note: string
  occurred_at: string
  occurred_on: string
}

const money = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  minimumFractionDigits: 2,
})

const shanghaiTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Shanghai",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

function getShanghaiMinutes(value: string) {
  const parts = shanghaiTimeFormatter.formatToParts(new Date(value))
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? 0)
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0)

  return hour * 60 + minute
}

function mapAccountingEntry(row: TimelineAccountingRow): TimelineEntry {
  const categoryLabel = getAccountingCategoryLabel(row.type, row.category) ?? "其它"
  const amount = money.format(Number(row.amount_cents) / 100)
  const actionLabel = row.type === "income" ? "收入" : "支出"
  const note = row.note.trim()

  return {
    id: `accounting-${row.id}`,
    source: "accounting",
    kind: "accounting",
    dateKey: row.occurred_on,
    startMinutes: getShanghaiMinutes(row.occurred_at),
    title: `${categoryLabel}${actionLabel}`,
    detail: note ? `${amount} · ${categoryLabel} · ${note}` : `${amount} · ${categoryLabel}`,
    href: "/accounting",
  }
}

export async function getTimelineDay(
  supabase: SupabaseClient,
  userId: string,
  dateKey: string
): Promise<TimelineDayData> {
  const { data, error } = await supabase
    .from("accounting_transactions")
    .select("id,type,amount_cents,category,note,occurred_at,occurred_on")
    .eq("user_id", userId)
    .eq("occurred_on", dateKey)
    .order("occurred_at", { ascending: true })
    .limit(1000)

  if (error) {
    throw new Error("读取时间线失败，请稍后再试")
  }

  return {
    dateKey,
    entries: (data as TimelineAccountingRow[]).map(mapAccountingEntry),
  }
}
