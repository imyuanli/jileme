import type { AccountingPeriod } from "@/lib/api/accounting"

export type AccountingPeriodStarts = Record<AccountingPeriod, string>

function shiftDate(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function getAccountingPeriodStarts(now = new Date()): AccountingPeriodStarts {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay()

  return {
    day: today,
    week: shiftDate(today, weekday === 0 ? -6 : 1 - weekday),
    month: `${today.slice(0, 7)}-01`,
  }
}
