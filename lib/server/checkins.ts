import type { SupabaseClient } from "@supabase/supabase-js"

import { CHECKIN_UNITS } from "@/lib/constants/checkins"
import type {
  CheckinCycleConfig,
  CheckinCycleKind,
  CheckinGoalRule,
  CheckinHistoryRecord,
  CheckinInsights,
  CheckinItem,
  CheckinOverview,
  CheckinPeriodState,
  CreateCheckinRequest,
} from "@/types/checkins"

type Row = Record<string, unknown>

const DAY_MS = 86_400_000
const UNIT_CODES = new Set(CHECKIN_UNITS.map((unit) => unit.value))
const dateOnly = (value: Date) => value.toISOString().slice(0, 10)
const parseDate = (value: string) => new Date(`${value}T12:00:00Z`)

export function isCheckinDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  return dateOnly(parseDate(value)) === value
}

function addMonths(date: Date, months: number) {
  const monthStart = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1, 12))
  const lastDay = new Date(
    Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 0, 12)
  ).getUTCDate()
  return new Date(
    Date.UTC(
      monthStart.getUTCFullYear(),
      monthStart.getUTCMonth(),
      Math.min(date.getUTCDate(), lastDay),
      12
    )
  )
}

export function periodBounds(
  dateKey: string,
  cycle: CheckinCycleKind,
  config: CheckinCycleConfig | null
) {
  const date = parseDate(dateKey)
  if (cycle === "daily") return [dateKey, dateKey] as const
  if (cycle === "monthly") {
    return [
      dateOnly(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 12))),
      dateOnly(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0, 12))),
    ] as const
  }
  if (cycle === "custom" && config?.unit === "month") {
    const anchor = parseDate(config.anchorDate)
    const monthDiff =
      (date.getUTCFullYear() - anchor.getUTCFullYear()) * 12 +
      date.getUTCMonth() -
      anchor.getUTCMonth()
    let periodIndex = Math.floor(monthDiff / config.interval)
    let start = addMonths(anchor, periodIndex * config.interval)
    if (start > date) {
      periodIndex -= 1
      start = addMonths(anchor, periodIndex * config.interval)
    }
    const nextStart = addMonths(anchor, (periodIndex + 1) * config.interval)
    const end = new Date(nextStart.getTime() - DAY_MS)
    return [dateOnly(start), dateOnly(end)] as const
  }
  const anchor = parseDate(config?.anchorDate ?? "1970-01-05")
  const days =
    cycle === "weekly"
      ? 7
      : cycle === "biweekly"
        ? 14
        : (config?.interval ?? 1) * (config?.unit === "week" ? 7 : 1)
  const diff = Math.floor((date.getTime() - anchor.getTime()) / DAY_MS)
  const start = new Date(anchor.getTime() + Math.floor(diff / days) * days * DAY_MS)
  const end = new Date(start.getTime() + (days - 1) * DAY_MS)
  return [dateOnly(start), dateOnly(end)] as const
}

export function getCheckinPeriodState(
  goalRule: CheckinGoalRule,
  value: number,
  targetValue: number | null,
  periodClosed = false
): CheckinPeriodState {
  if (goalRule === "none") return "tracking"
  if (goalRule === "at_least") {
    if (targetValue != null && value >= targetValue) return "completed"
    return periodClosed ? "failed" : "in_progress"
  }
  if (targetValue != null && value > targetValue) return "failed"
  return periodClosed ? "completed" : "in_progress"
}

export function didReachCheckinThreshold(
  before: number,
  addedValue: number,
  thresholdValue: number | null
) {
  return thresholdValue != null && before < thresholdValue && before + addedValue >= thresholdValue
}

export function validateCheckinInput(input: Partial<CreateCheckinRequest>) {
  if (!input.name?.trim()) return "请填写打卡名称"
  if (input.name.trim().length > 80) return "打卡名称不能超过 80 个字"
  if (!input.goalRule || !["at_least", "at_most", "none"].includes(input.goalRule))
    return "请选择这个周期怎么算"
  if (!input.unitCode || !UNIT_CODES.has(input.unitCode)) return "请选择单位"
  if (!Number.isFinite(input.stepValue) || Number(input.stepValue) <= 0)
    return "每次记录的数值必须大于 0"
  if (
    !input.cycleKind ||
    !["daily", "weekly", "biweekly", "monthly", "custom"].includes(input.cycleKind)
  )
    return "请选择循环周期"
  if (input.cycleKind === "custom") {
    const config = input.cycleConfig
    if (
      !config ||
      !Number.isInteger(config.interval) ||
      config.interval < 1 ||
      config.interval > 365 ||
      !["day", "week", "month"].includes(config.unit) ||
      !isCheckinDateKey(config.anchorDate)
    )
      return "请填写有效的自定义周期"
  } else if (input.cycleConfig != null) return "固定周期不能包含自定义配置"
  if (!isCheckinDateKey(input.startsOn)) return "开始日期不正确"
  if (input.goalRule === "none" && input.targetValue != null) return "只记录数量时不能设置目标"
  if (
    input.goalRule === "at_least" &&
    (!Number.isFinite(input.targetValue) || Number(input.targetValue) <= 0)
  )
    return "要达到的数量必须大于 0"
  if (
    input.goalRule === "at_most" &&
    (!Number.isFinite(input.targetValue) || Number(input.targetValue) < 0)
  )
    return "不能超过的数量不能小于 0"
  if (
    input.thresholdValue != null &&
    (!Number.isFinite(input.thresholdValue) || Number(input.thresholdValue) <= 0)
  )
    return "提醒数量必须大于 0"
  return null
}

function normalizeInput(input: CreateCheckinRequest) {
  return {
    name: input.name.trim(),
    goal_rule: input.goalRule,
    unit_code: input.unitCode,
    step_value: input.stepValue,
    target_value: input.goalRule === "none" ? null : input.targetValue,
    cycle_kind: input.cycleKind,
    cycle_config: input.cycleKind === "custom" ? input.cycleConfig : null,
    starts_on: input.startsOn,
    threshold_value: input.thresholdValue ?? null,
    reminder_times: input.reminderTimes ?? [],
    updated_at: new Date().toISOString(),
  }
}

function getRecordCount(row: Row) {
  const relation = row.checkin_records
  if (!Array.isArray(relation)) return 0
  return Number((relation[0] as Row | undefined)?.count ?? 0)
}

function sumRecords(records: Row[]) {
  return records.reduce((sum, record) => sum + Number(record.value), 0)
}

function mapItem(
  row: Row,
  records: Row[],
  dateKey: string,
  bounds: readonly string[]
): CheckinItem {
  const periodRecords = records.filter(
    (record) =>
      String(record.item_id) === String(row.id) &&
      String(record.occurred_on) >= bounds[0] &&
      String(record.occurred_on) <= bounds[1]
  )
  const todayRecords = periodRecords.filter((record) => record.occurred_on === dateKey)
  const periodValue = sumRecords(periodRecords)
  const goalRule = row.goal_rule as CheckinGoalRule
  const targetValue = row.target_value == null ? null : Number(row.target_value)
  return {
    id: String(row.id),
    name: String(row.name),
    goalRule,
    unitCode: row.unit_code as CheckinItem["unitCode"],
    stepValue: Number(row.step_value),
    targetValue,
    cycleKind: row.cycle_kind as CheckinCycleKind,
    cycleConfig: (row.cycle_config as CheckinCycleConfig | null) ?? null,
    thresholdValue: row.threshold_value == null ? null : Number(row.threshold_value),
    todayValue: sumRecords(todayRecords),
    periodValue,
    periodStart: bounds[0],
    periodEnd: bounds[1],
    startsOn: String(row.starts_on),
    periodState: getCheckinPeriodState(goalRule, periodValue, targetValue),
    hasRecords: getRecordCount(row) > 0,
    reminderTimes: Array.isArray(row.reminder_times) ? row.reminder_times.map(String) : [],
  }
}

async function getOwnedItem(supabase: SupabaseClient, userId: string, id: string) {
  const { data, error } = await supabase
    .from("checkin_items")
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .eq("archived", false)
    .single()
  if (error || !data) throw new Error("打卡不存在")
  return data as Row
}

export async function listCheckins(
  supabase: SupabaseClient,
  userId: string,
  dateKey: string
): Promise<CheckinOverview> {
  const { data: itemRows, error } = await supabase
    .from("checkin_items")
    .select("*, checkin_records(count)")
    .eq("user_id", userId)
    .eq("archived", false)
    .lte("starts_on", dateKey)
    .order("created_at")
  if (error) throw error
  const items = (itemRows ?? []) as Row[]
  if (items.length === 0) return { dateKey, items: [] }
  const bounds = items.map((item) =>
    periodBounds(
      dateKey,
      item.cycle_kind as CheckinCycleKind,
      item.cycle_config as CheckinCycleConfig | null
    )
  )
  const from = bounds.reduce((value, item) => (item[0] < value ? item[0] : value), bounds[0][0])
  const to = bounds.reduce((value, item) => (item[1] > value ? item[1] : value), bounds[0][1])
  const { data: records, error: recordsError } = await supabase
    .from("checkin_records")
    .select("item_id, occurred_on, value, created_at")
    .eq("user_id", userId)
    .gte("occurred_on", from)
    .lte("occurred_on", to)
    .order("created_at")
  if (recordsError) throw recordsError
  return {
    dateKey,
    items: items.map((item, index) =>
      mapItem(item, (records ?? []) as Row[], dateKey, bounds[index])
    ),
  }
}

export async function createCheckin(
  supabase: SupabaseClient,
  userId: string,
  input: CreateCheckinRequest
) {
  const { data, error } = await supabase
    .from("checkin_items")
    .insert({ user_id: userId, ...normalizeInput(input) })
    .select("id")
    .single()
  if (error) throw error
  return data
}

export async function updateCheckin(
  supabase: SupabaseClient,
  userId: string,
  id: string,
  input: CreateCheckinRequest
) {
  const existing = await getOwnedItem(supabase, userId, id)
  if (existing.unit_code !== input.unitCode) {
    const { count, error: countError } = await supabase
      .from("checkin_records")
      .select("id", { count: "exact", head: true })
      .eq("item_id", id)
      .eq("user_id", userId)
    if (countError) throw countError
    if ((count ?? 0) > 0) throw new Error("已有记录后不能修改单位")
  }
  const { data, error } = await supabase
    .from("checkin_items")
    .update(normalizeInput(input))
    .eq("id", id)
    .eq("user_id", userId)
    .select("id")
    .single()
  if (error) throw error
  return data
}

export async function recordCheckin(
  supabase: SupabaseClient,
  userId: string,
  itemId: string,
  occurredOn: string,
  clientEventId?: string
) {
  const item = await getOwnedItem(supabase, userId, itemId)
  if (occurredOn < String(item.starts_on)) throw new Error("不能在打卡开始前记录")
  const bounds = periodBounds(
    occurredOn,
    item.cycle_kind as CheckinCycleKind,
    item.cycle_config as CheckinCycleConfig | null
  )
  const { data: previousRows, error: previousError } = await supabase
    .from("checkin_records")
    .select("value")
    .eq("item_id", itemId)
    .gte("occurred_on", bounds[0])
    .lte("occurred_on", bounds[1])
  if (previousError) throw previousError
  const before = (previousRows ?? []).reduce((sum, row) => sum + Number(row.value), 0)
  const value = Number(item.step_value)
  const { error } = await supabase.from("checkin_records").insert({
    item_id: itemId,
    user_id: userId,
    occurred_on: occurredOn,
    value,
    client_event_id: clientEventId ?? null,
  })
  if (error && error.code !== "23505") throw error
  const thresholdReached =
    error?.code !== "23505" &&
    didReachCheckinThreshold(
      before,
      value,
      item.threshold_value == null ? null : Number(item.threshold_value)
    )
  const overview = await listCheckins(supabase, userId, occurredOn)
  const result = overview.items.find((entry) => entry.id === itemId)
  if (!result) throw new Error("打卡记录读取失败")
  return { item: result, thresholdReached }
}

export async function getCheckinHistory(
  supabase: SupabaseClient,
  userId: string,
  itemId: string,
  from?: string | null,
  to?: string | null
): Promise<CheckinHistoryRecord[]> {
  await getOwnedItem(supabase, userId, itemId)
  let query = supabase
    .from("checkin_records")
    .select("id, occurred_on, value, note, location_label, created_at")
    .eq("item_id", itemId)
    .eq("user_id", userId)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })
  if (from) query = query.gte("occurred_on", from)
  if (to) query = query.lte("occurred_on", to)
  const { data, error } = await query.limit(500)
  if (error) throw error
  return (data ?? []).map((row) => ({
    id: row.id,
    occurredOn: row.occurred_on,
    value: Number(row.value),
    note: row.note,
    locationLabel: row.location_label,
    createdAt: row.created_at,
  }))
}

export async function updateCheckinRecord(
  supabase: SupabaseClient,
  userId: string,
  recordId: string,
  input: { note?: string; locationLabel?: string }
) {
  const { error } = await supabase
    .from("checkin_records")
    .update({ note: input.note?.trim() ?? "", location_label: input.locationLabel?.trim() ?? "" })
    .eq("id", recordId)
    .eq("user_id", userId)
  if (error) throw error
}

export async function deleteCheckinRecord(
  supabase: SupabaseClient,
  userId: string,
  recordId: string
) {
  const { error } = await supabase
    .from("checkin_records")
    .delete()
    .eq("id", recordId)
    .eq("user_id", userId)
  if (error) throw error
}

function countPeriodResults(item: Row, records: Row[], from: string, to: string, asOf: string) {
  const goalRule = item.goal_rule as CheckinGoalRule
  if (goalRule === "none") return { completedPeriods: 0, failedPeriods: 0 }
  const startsOn = String(item.starts_on)
  const evaluationEnd = to < asOf ? to : asOf
  let cursor = from > startsOn ? from : startsOn
  let completedPeriods = 0
  let failedPeriods = 0
  const visited = new Set<string>()
  while (cursor <= evaluationEnd) {
    const bounds = periodBounds(
      cursor,
      item.cycle_kind as CheckinCycleKind,
      item.cycle_config as CheckinCycleConfig | null
    )
    if (visited.has(bounds[0])) break
    visited.add(bounds[0])
    const periodValue = sumRecords(
      records.filter(
        (record) =>
          String(record.occurred_on) >= bounds[0] && String(record.occurred_on) <= bounds[1]
      )
    )
    const isWholeTrackedPeriod = bounds[0] >= from && bounds[0] >= startsOn && bounds[1] <= to
    if (isWholeTrackedPeriod) {
      const state = getCheckinPeriodState(
        goalRule,
        periodValue,
        item.target_value == null ? null : Number(item.target_value),
        bounds[1] < asOf
      )
      if (state === "completed") completedPeriods += 1
      if (state === "failed") failedPeriods += 1
    }
    cursor = dateOnly(new Date(parseDate(bounds[1]).getTime() + DAY_MS))
  }
  return { completedPeriods, failedPeriods }
}

export async function getCheckinInsights(
  supabase: SupabaseClient,
  userId: string,
  from: string,
  to: string,
  asOf: string
): Promise<CheckinInsights> {
  const effectiveTo = to < asOf ? to : asOf
  const [{ data: items, error: itemsError }, { data: records, error: recordsError }] =
    await Promise.all([
      supabase
        .from("checkin_items")
        .select("id, name, goal_rule, unit_code, target_value, cycle_kind, cycle_config, starts_on")
        .eq("user_id", userId)
        .eq("archived", false)
        .lte("starts_on", to),
      supabase
        .from("checkin_records")
        .select("item_id, occurred_on, value, location_label")
        .eq("user_id", userId)
        .gte("occurred_on", from)
        .lte("occurred_on", effectiveTo),
    ])
  if (itemsError) throw itemsError
  if (recordsError) throw recordsError
  return {
    from,
    to,
    items: (items ?? []).map((item) => {
      const own = ((records ?? []) as Row[]).filter((record) => record.item_id === item.id)
      const locationCounts = new Map<string, number>()
      const dayCounts = new Map<string, number>()
      own.forEach((record) => {
        const date = String(record.occurred_on)
        dayCounts.set(date, (dayCounts.get(date) ?? 0) + Number(record.value))
        if (record.location_label) {
          const label = String(record.location_label)
          locationCounts.set(label, (locationCounts.get(label) ?? 0) + 1)
        }
      })
      const days: { date: string; value: number }[] = []
      for (
        let cursor = parseDate(from);
        cursor <= parseDate(effectiveTo);
        cursor = new Date(cursor.getTime() + DAY_MS)
      ) {
        const date = dateOnly(cursor)
        days.push({ date, value: dayCounts.get(date) ?? 0 })
      }
      return {
        itemId: item.id,
        name: item.name,
        goalRule: item.goal_rule as CheckinGoalRule,
        unitCode: item.unit_code,
        totalValue: sumRecords(own),
        recordCount: own.length,
        ...countPeriodResults(item as Row, own, from, to, asOf),
        locations: [...locationCounts]
          .map(([label, count]) => ({ label, count }))
          .sort((a, b) => b.count - a.count),
        days,
      }
    }),
  }
}

export async function deleteCheckin(supabase: SupabaseClient, userId: string, id: string) {
  const { error } = await supabase
    .from("checkin_items")
    .update({ archived: true })
    .eq("id", id)
    .eq("user_id", userId)
  if (error) throw error
}
