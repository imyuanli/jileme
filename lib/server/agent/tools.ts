import type { SupabaseClient } from "@supabase/supabase-js"
import { tool } from "ai"
import { z } from "zod"

import { ACCOUNTING_CATEGORY_CODES } from "@/lib/constants/accounting"
import { isDateKey } from "@/lib/date-key"
import { createAccountingTransaction, getAccountingMonth } from "@/lib/server/accounting"
import { listCheckins, recordCheckin } from "@/lib/server/checkins"
import { listGoals, updateGoalProgress } from "@/lib/server/goals"
import { getHomeDay } from "@/lib/server/home"
import type { AgentTools } from "@/types/agent"

const dateSchema = z.string().refine(isDateKey, "日期必须是 YYYY-MM-DD")
const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "月份必须是 YYYY-MM")
const accountingCategorySchema = z.enum([
  ...ACCOUNTING_CATEGORY_CODES.expense,
  ...ACCOUNTING_CATEGORY_CODES.income,
] as [string, ...string[]])
const createAccountingTransactionInputSchema = z.object({
  type: z.enum(["expense", "income"]),
  amountCents: z.number().int().positive().max(99_999_999_999),
  category: accountingCategorySchema.describe("记了么账单分类代码"),
  note: z.string().max(200),
  occurredOn: dateSchema,
})
const recordCheckinInputSchema = z.object({
  itemId: z.string().uuid(),
  occurredOn: dateSchema,
})
const updateGoalProgressInputSchema = z.object({
  goalId: z.string().uuid(),
  value: z.number().nonnegative(),
  note: z.string().max(200),
  recordedOn: dateSchema,
})

const SIMPLE_RELATIVE_DATES = {
  今天: 0,
  今日: 0,
  昨天: -1,
  昨日: -1,
  前天: -2,
} as const

const SIMPLE_RELATIVE_DATE_PATTERN = /今天|今日|昨天|昨日|前天/g
const OTHER_DATE_REFERENCE_PATTERN =
  /(?:\d{4}\s*[-/年]\s*\d{1,2}(?:\s*[-/月]\s*\d{1,2}\s*[日号]?)?|\d{1,2}\s*[-/]\s*\d{1,2}|\d{1,2}\s*月\s*\d{1,2}\s*[日号]?|\d{1,2}\s*[日号]|(?:上|这|本|下)?(?:周|星期|礼拜)(?:[一二三四五六日天1-7])?|(?:上|这|本|下)个?月|去年|今年|明年|大前天|明天|后天)/

function shiftDateKey(value: string, days: number) {
  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + days))
  return [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()]
    .map((part, index) => (index === 0 ? String(part) : String(part).padStart(2, "0")))
    .join("-")
}

function getFixedRecordDate(userText: string, localDate: string) {
  if (OTHER_DATE_REFERENCE_PATTERN.test(userText)) return null

  const offsets = new Set(
    [...userText.matchAll(SIMPLE_RELATIVE_DATE_PATTERN)].map(
      ([label]) => SIMPLE_RELATIVE_DATES[label as keyof typeof SIMPLE_RELATIVE_DATES]
    )
  )
  if (offsets.size > 1) return null

  const [offset = 0] = offsets
  return shiftDateKey(localDate, offset)
}

export const AGENT_WRITE_TOOL_NAMES = [
  "createAccountingTransaction",
  "recordCheckin",
  "updateGoalProgress",
] as const

export type AgentWriteToolName = (typeof AGENT_WRITE_TOOL_NAMES)[number]

export function isAgentWriteToolName(value: string): value is AgentWriteToolName {
  return (AGENT_WRITE_TOOL_NAMES as readonly string[]).includes(value)
}

async function executeAccountingTransaction(
  supabase: SupabaseClient,
  userId: string,
  input: AgentTools["createAccountingTransaction"]["input"],
  toolCallId: string
) {
  if (!ACCOUNTING_CATEGORY_CODES[input.type].has(input.category)) {
    throw new Error("账单分类不正确")
  }
  return createAccountingTransaction(supabase, userId, {
    ...input,
    ledgerSelection: { mode: "quick-defaults" },
    clientEventId: toolCallId,
  })
}

async function executeCheckin(
  supabase: SupabaseClient,
  userId: string,
  input: AgentTools["recordCheckin"]["input"],
  toolCallId: string
) {
  return recordCheckin(supabase, userId, input.itemId, input.occurredOn, toolCallId)
}

async function executeGoalProgress(
  supabase: SupabaseClient,
  userId: string,
  input: AgentTools["updateGoalProgress"]["input"],
  toolCallId: string
) {
  await updateGoalProgress(supabase, userId, input.goalId, {
    value: input.value,
    note: input.note,
    recordedOn: input.recordedOn,
    clientEventId: toolCallId,
  })
  return { updated: true as const }
}

export async function executeAgentWriteTool({
  supabase,
  userId,
  toolName,
  input,
  toolCallId,
}: {
  supabase: SupabaseClient
  userId: string
  toolName: AgentWriteToolName
  input: unknown
  toolCallId: string
}) {
  if (toolName === "createAccountingTransaction") {
    return executeAccountingTransaction(
      supabase,
      userId,
      createAccountingTransactionInputSchema.parse(input),
      toolCallId
    )
  }
  if (toolName === "recordCheckin") {
    return executeCheckin(supabase, userId, recordCheckinInputSchema.parse(input), toolCallId)
  }
  return executeGoalProgress(
    supabase,
    userId,
    updateGoalProgressInputSchema.parse(input),
    toolCallId
  )
}

function createAgentToolSet(
  supabase: SupabaseClient,
  userId: string,
  recordDateSchema: z.ZodType<string>
) {
  return {
    listRecordOptions: tool({
      description:
        "读取用户现有的打卡项目和目标。准备打卡、更新目标，或判断消费是否对应已有管理项目时先调用。",
      inputSchema: z.object({ date: dateSchema }),
      execute: async ({ date }) => {
        const [checkins, goals] = await Promise.all([
          listCheckins(supabase, userId, date),
          listGoals(supabase, userId),
        ])
        return { checkins: checkins.items, goals: goals.items }
      },
    }),
    getDayRecords: tool({
      description: "查询指定日期的账单和打卡概览，用于回答用户对当天记录的提问。",
      inputSchema: z.object({ date: dateSchema }),
      execute: ({ date }) => getHomeDay(supabase, userId, date),
    }),
    getAccountingMonth: tool({
      description: "查询指定月份的账单、收支汇总和预算状态。",
      inputSchema: z.object({ month: monthSchema }),
      execute: ({ month }) => getAccountingMonth(supabase, userId, month),
    }),
    createAccountingTransaction: tool({
      description:
        "创建一笔账单。只有用户明确表达了金额和收支含义时调用；每一笔不同消费或收入都要单独调用。",
      inputSchema: createAccountingTransactionInputSchema.extend({ occurredOn: recordDateSchema }),
      execute: (input, { toolCallId }) =>
        executeAccountingTransaction(supabase, userId, input, toolCallId),
    }),
    recordCheckin: tool({
      description: "为一个已经存在的打卡项目记录一次完成。不得自行创建新的打卡项目。",
      inputSchema: recordCheckinInputSchema.extend({ occurredOn: recordDateSchema }),
      execute: (input, { toolCallId }) => executeCheckin(supabase, userId, input, toolCallId),
    }),
    updateGoalProgress: tool({
      description:
        "把一个已经存在的目标更新到用户明确说出的累计进度值。不得把本次增量误当作累计值，也不得自行创建目标。",
      inputSchema: updateGoalProgressInputSchema.extend({ recordedOn: recordDateSchema }),
      execute: (input, { toolCallId }) => executeGoalProgress(supabase, userId, input, toolCallId),
    }),
  }
}

export function createAgentTools(
  supabase: SupabaseClient,
  userId: string,
  context: { localDate: string; userText: string }
) {
  const fixedRecordDate = getFixedRecordDate(context.userText, context.localDate)
  const recordDateSchema: z.ZodType<string> = fixedRecordDate
    ? z.literal(fixedRecordDate).describe(`本次记录日期只能是用户当地日期 ${fixedRecordDate}`)
    : dateSchema.describe("根据用户当前消息中的明确日期填写 YYYY-MM-DD")

  return createAgentToolSet(supabase, userId, recordDateSchema)
}

export function createAgentHistoryValidationTools(supabase: SupabaseClient, userId: string) {
  return createAgentToolSet(supabase, userId, dateSchema)
}

export type AgentToolSet = ReturnType<typeof createAgentTools>

export const AGENT_WRITE_TOOL_APPROVAL = {
  createAccountingTransaction: "user-approval",
  recordCheckin: "user-approval",
  updateGoalProgress: "user-approval",
} as const

export const AGENT_READ_TOOLS = [
  "listRecordOptions",
  "getDayRecords",
  "getAccountingMonth",
] as const

export const AGENT_RECORD_TOOLS = [
  ...AGENT_READ_TOOLS,
  "createAccountingTransaction",
  "recordCheckin",
  "updateGoalProgress",
] as const
