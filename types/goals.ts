import type { CheckinUnitCode } from "@/types/checkins"

export type GoalProgressKind = "numeric" | "percentage"
export type GoalStatus = "active" | "completed" | "archived"
export type GoalItem = {
  id: string
  name: string
  description: string
  progressKind: GoalProgressKind
  unitCode: CheckinUnitCode | null
  targetValue: number
  currentValue: number
  startsOn: string
  endsOn: string
  status: GoalStatus
  checkinIds: string[]
}
export type GoalOverview = { items: GoalItem[] }
export type SaveGoalRequest = {
  name: string
  description?: string
  progressKind: GoalProgressKind
  unitCode?: CheckinUnitCode | null
  targetValue: number
  startsOn: string
  endsOn: string
  checkinIds?: string[]
}
export type UpdateGoalProgressRequest = {
  value: number
  note?: string
  recordedOn: string
  clientEventId?: string
}
export type GoalProgressEntry = {
  id: string
  value: number
  note: string
  recordedOn: string
  createdAt: string
}
