import type { CheckinCycleKind, CheckinGoalRule, CheckinUnitCode } from "@/types/checkins"

export const CHECKIN_UNITS: { value: CheckinUnitCode; label: string }[] = [
  ["times", "次"],
  ["cups", "杯"],
  ["pills", "片"],
  ["items", "个"],
  ["books", "本"],
  ["pages", "页"],
  ["milliliters", "毫升"],
  ["liters", "升"],
  ["meters", "米"],
  ["kilometers", "公里"],
  ["minutes", "分钟"],
  ["hours", "小时"],
  ["days", "天"],
  ["yuan", "元"],
  ["jin", "斤"],
  ["kilograms", "公斤"],
].map(([value, label]) => ({ value: value as CheckinUnitCode, label }))

export const CHECKIN_CYCLES: { value: CheckinCycleKind; label: string }[] = [
  { value: "daily", label: "每天" },
  { value: "weekly", label: "每周" },
  { value: "biweekly", label: "每两周" },
  { value: "monthly", label: "每月" },
  { value: "custom", label: "自定义" },
]

export const CHECKIN_GOAL_RULES: { value: CheckinGoalRule; label: string }[] = [
  { value: "at_least", label: "达到一个数量算完成" },
  { value: "at_most", label: "不超过一个数量算完成" },
  { value: "none", label: "只记录发生了多少" },
]
