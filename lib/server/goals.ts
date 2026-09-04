import type { SupabaseClient } from "@supabase/supabase-js"

import type {
  GoalItem,
  GoalOverview,
  SaveGoalRequest,
  UpdateGoalProgressRequest,
} from "@/types/goals"

const UNIT_CODES = [
  "times",
  "cups",
  "pills",
  "items",
  "books",
  "pages",
  "milliliters",
  "liters",
  "meters",
  "kilometers",
  "minutes",
  "hours",
  "days",
  "yuan",
  "jin",
  "kilograms",
]

function validateGoal(input: Partial<SaveGoalRequest>) {
  if (!input.name?.trim()) return "请填写目标名称"
  if (!input.progressKind || !["numeric", "percentage"].includes(input.progressKind))
    return "请选择衡量方式"
  if (!input.startsOn || !input.endsOn || input.startsOn > input.endsOn) return "目标日期不正确"
  if (input.progressKind === "percentage")
    return input.targetValue === 100 ? null : "完成度目标固定为 100%"
  if (
    !input.unitCode ||
    !UNIT_CODES.includes(input.unitCode) ||
    !input.targetValue ||
    input.targetValue <= 0
  )
    return "请填写有效的目标值和单位"
  return null
}

function mapGoal(
  row: Record<string, unknown>,
  relations: { goal_id: string; checkin_id: string }[]
): GoalItem {
  return {
    id: String(row.id),
    name: String(row.name),
    description: String(row.description ?? ""),
    progressKind: row.progress_kind as GoalItem["progressKind"],
    unitCode: row.unit_code as GoalItem["unitCode"],
    targetValue: Number(row.target_value),
    currentValue: Number(row.current_value),
    startsOn: String(row.starts_on),
    endsOn: String(row.ends_on),
    status: row.status as GoalItem["status"],
    checkinIds: relations
      .filter((relation) => relation.goal_id === row.id)
      .map((relation) => relation.checkin_id),
  }
}

async function replaceRelations(
  supabase: SupabaseClient,
  userId: string,
  goalId: string,
  checkinIds: string[]
) {
  const { error: deleteError } = await supabase
    .from("goal_checkins")
    .delete()
    .eq("goal_id", goalId)
    .eq("user_id", userId)
  if (deleteError) throw deleteError
  if (checkinIds.length === 0) return
  const { data: owned, error: ownedError } = await supabase
    .from("checkin_items")
    .select("id")
    .eq("user_id", userId)
    .in("id", checkinIds)
  if (ownedError) throw ownedError
  if ((owned ?? []).length !== new Set(checkinIds).size) throw new Error("包含无效打卡")
  const { error } = await supabase.from("goal_checkins").insert(
    [...new Set(checkinIds)].map((checkinId) => ({
      goal_id: goalId,
      checkin_id: checkinId,
      user_id: userId,
    }))
  )
  if (error) throw error
}

export { validateGoal }

export async function listGoals(supabase: SupabaseClient, userId: string): Promise<GoalOverview> {
  const [{ data: rows, error }, { data: relations, error: relationError }] = await Promise.all([
    supabase
      .from("goals")
      .select("*")
      .eq("user_id", userId)
      .neq("status", "archived")
      .order("created_at"),
    supabase.from("goal_checkins").select("goal_id, checkin_id").eq("user_id", userId),
  ])
  if (error) throw error
  if (relationError) throw relationError
  return { items: (rows ?? []).map((row) => mapGoal(row, relations ?? [])) }
}

export async function createGoal(supabase: SupabaseClient, userId: string, input: SaveGoalRequest) {
  const percentage = input.progressKind === "percentage"
  const { data, error } = await supabase
    .from("goals")
    .insert({
      user_id: userId,
      name: input.name.trim(),
      description: input.description?.trim() ?? "",
      progress_kind: input.progressKind,
      unit_code: percentage ? null : input.unitCode,
      target_value: percentage ? 100 : input.targetValue,
      starts_on: input.startsOn,
      ends_on: input.endsOn,
    })
    .select("id")
    .single()
  if (error) throw error
  await replaceRelations(supabase, userId, data.id, input.checkinIds ?? [])
  return data
}

export async function updateGoal(
  supabase: SupabaseClient,
  userId: string,
  id: string,
  input: SaveGoalRequest
) {
  const percentage = input.progressKind === "percentage"
  const { error } = await supabase
    .from("goals")
    .update({
      name: input.name.trim(),
      description: input.description?.trim() ?? "",
      progress_kind: input.progressKind,
      unit_code: percentage ? null : input.unitCode,
      target_value: percentage ? 100 : input.targetValue,
      starts_on: input.startsOn,
      ends_on: input.endsOn,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", userId)
  if (error) throw error
  await replaceRelations(supabase, userId, id, input.checkinIds ?? [])
}

export async function updateGoalProgress(
  supabase: SupabaseClient,
  userId: string,
  id: string,
  input: UpdateGoalProgressRequest
) {
  const { data: goal, error: goalError } = await supabase
    .from("goals")
    .select("target_value")
    .eq("id", id)
    .eq("user_id", userId)
    .single()
  if (goalError || !goal) throw new Error("目标不存在")
  const value = Math.max(0, input.value)
  const { error } = await supabase.from("goal_progress_entries").insert({
    goal_id: id,
    user_id: userId,
    value,
    note: input.note?.trim() ?? "",
    recorded_on: input.recordedOn,
  })
  if (error) throw error
  const { error: updateError } = await supabase
    .from("goals")
    .update({
      current_value: value,
      status: value >= Number(goal.target_value) ? "completed" : "active",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", userId)
  if (updateError) throw updateError
}

export async function getGoalHistory(supabase: SupabaseClient, userId: string, id: string) {
  const { data, error } = await supabase
    .from("goal_progress_entries")
    .select("id, value, note, recorded_on, created_at")
    .eq("goal_id", id)
    .eq("user_id", userId)
    .order("recorded_on", { ascending: false })
    .limit(200)
  if (error) throw error
  return (data ?? []).map((row) => ({
    id: row.id,
    value: Number(row.value),
    note: row.note,
    recordedOn: row.recorded_on,
    createdAt: row.created_at,
  }))
}

export async function deleteGoal(supabase: SupabaseClient, userId: string, id: string) {
  const { error } = await supabase
    .from("goals")
    .update({ status: "archived", updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId)
  if (error) throw error
}
