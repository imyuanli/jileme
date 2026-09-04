export type CheckinUnitCode =
  | "times"
  | "cups"
  | "pills"
  | "items"
  | "books"
  | "pages"
  | "milliliters"
  | "liters"
  | "meters"
  | "kilometers"
  | "minutes"
  | "hours"
  | "days"
  | "yuan"
  | "jin"
  | "kilograms"
export type CheckinCycleKind = "daily" | "weekly" | "biweekly" | "monthly" | "custom"
export type CheckinCycleUnit = "day" | "week" | "month"
export type CheckinGoalRule = "at_least" | "at_most" | "none"
export type CheckinPeriodState = "in_progress" | "completed" | "failed" | "tracking"
export type CheckinCycleConfig = { interval: number; unit: CheckinCycleUnit; anchorDate: string }
export type CheckinItem = {
  id: string
  name: string
  goalRule: CheckinGoalRule
  unitCode: CheckinUnitCode
  stepValue: number
  targetValue: number | null
  cycleKind: CheckinCycleKind
  cycleConfig: CheckinCycleConfig | null
  thresholdValue: number | null
  todayValue: number
  periodValue: number
  periodStart: string
  periodEnd: string
  startsOn: string
  periodState: CheckinPeriodState
  hasRecords: boolean
  reminderTimes: string[]
}
export type CheckinOverview = { dateKey: string; items: CheckinItem[] }
export type CreateCheckinRequest = {
  name: string
  goalRule: CheckinGoalRule
  unitCode: CheckinUnitCode
  stepValue: number
  targetValue?: number | null
  cycleKind: CheckinCycleKind
  cycleConfig?: CheckinCycleConfig | null
  thresholdValue?: number | null
  reminderTimes?: string[]
  startsOn: string
}
export type RecordCheckinRequest = { itemId: string; occurredOn: string; clientEventId?: string }
export type RecordCheckinResponse = { item: CheckinItem; thresholdReached: boolean }
export type CheckinHistoryRecord = {
  id: string
  occurredOn: string
  value: number
  note: string
  locationLabel: string
  createdAt: string
}
export type CheckinInsights = {
  from: string
  to: string
  items: {
    itemId: string
    name: string
    goalRule: CheckinGoalRule
    unitCode: CheckinUnitCode
    totalValue: number
    recordCount: number
    completedPeriods: number
    failedPeriods: number
    locations: { label: string; count: number }[]
    days: { date: string; value: number }[]
  }[]
}
export const CHECKIN_UNIT_LABELS: Record<CheckinUnitCode, string> = {
  times: "次",
  cups: "杯",
  pills: "片",
  items: "个",
  books: "本",
  pages: "页",
  milliliters: "毫升",
  liters: "升",
  meters: "米",
  kilometers: "公里",
  minutes: "分钟",
  hours: "小时",
  days: "天",
  yuan: "元",
  jin: "斤",
  kilograms: "公斤",
}
export const CHECKIN_CYCLE_LABELS: Record<CheckinCycleKind, string> = {
  daily: "每天",
  weekly: "每周",
  biweekly: "每两周",
  monthly: "每月",
  custom: "自定义",
}
