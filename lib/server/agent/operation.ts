import { z } from "zod"
import { isToolUIPart } from "ai"

import { isDateKey } from "@/lib/date-key"
import {
  AGENT_ACTIVE_OPERATION_STATES,
  type AgentActiveOperation,
  type AgentOperationRelation,
  type AgentUIMessage,
} from "@/types/agent"

const ACTIVE_OPERATION_TTL_MS = 24 * 60 * 60 * 1000

const activeOperationSchema = z.object({
  version: z.literal(1),
  id: z.string().uuid(),
  kind: z.literal("record_action"),
  state: z.enum(AGENT_ACTIVE_OPERATION_STATES),
  sourceMessageId: z.string().min(1).max(120),
  sourceText: z.string().min(1).max(2000),
  resolvedRecordDate: z.string().refine(isDateKey).nullable(),
  toolCallIds: z.array(z.string().min(1).max(120)).max(30),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
})

const RELATIVE_DATE_OFFSETS = {
  今天: 0,
  今日: 0,
  昨天: -1,
  昨日: -1,
  前天: -2,
} as const

const RELATIVE_DATE_PATTERN = /今天|今日|昨天|昨日|前天/g
const FULL_DATE_PATTERN = /(\d{4})\s*(?:[-/年])\s*([01]?\d)\s*(?:[-/月])\s*([0-3]?\d)\s*[日号]?/g
const MONTH_DAY_DATE_PATTERN = /([01]?\d)\s*(?:[-/月])\s*([0-3]?\d)\s*[日号]?/g
const OTHER_DATE_REFERENCE_PATTERN =
  /(?:\d{1,2}\s*[日号]|(?:上|这|本|下)?(?:周|星期|礼拜)(?:[一二三四五六日天1-7])?|(?:上|这|本|下)个?月|去年|今年|明年|大前天|明天|后天)/
const CONTINUATION_ONLY_PATTERN =
  /^\s*(继续|接着|接着来|重试|再试一次|重新整理|按刚才的来)[！!。.]?\s*$/

export type OperationDateResolution = {
  hasDateReference: boolean
  resolvedDate: string | null
}

function shiftDateKey(value: string, days: number) {
  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + days))
  return [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()]
    .map((part, index) => (index === 0 ? String(part) : String(part).padStart(2, "0")))
    .join("-")
}

export function resolveOperationDate(text: string, localDate: string): OperationDateResolution {
  const resolvedDates: Array<string | null> = []
  let remainingText = text.replace(FULL_DATE_PATTERN, (_match, year, month, day) => {
    const value = `${year}-${String(Number(month)).padStart(2, "0")}-${String(Number(day)).padStart(2, "0")}`
    resolvedDates.push(isDateKey(value) ? value : null)
    return " "
  })
  remainingText = remainingText.replace(MONTH_DAY_DATE_PATTERN, (_match, month, day) => {
    const value = `${localDate.slice(0, 4)}-${String(Number(month)).padStart(2, "0")}-${String(Number(day)).padStart(2, "0")}`
    resolvedDates.push(isDateKey(value) ? value : null)
    return " "
  })

  if (OTHER_DATE_REFERENCE_PATTERN.test(remainingText)) {
    return { hasDateReference: true, resolvedDate: null }
  }

  const offsets = new Set(
    [...remainingText.matchAll(RELATIVE_DATE_PATTERN)].map(
      ([label]) => RELATIVE_DATE_OFFSETS[label as keyof typeof RELATIVE_DATE_OFFSETS]
    )
  )
  for (const offset of offsets) resolvedDates.push(shiftDateKey(localDate, offset))

  if (resolvedDates.length > 1 || resolvedDates.some((value) => value === null)) {
    return { hasDateReference: true, resolvedDate: null }
  }
  if (resolvedDates.length === 1) {
    return { hasDateReference: true, resolvedDate: resolvedDates[0] }
  }
  return { hasDateReference: false, resolvedDate: null }
}

export function parseAgentActiveOperation(value: unknown): AgentActiveOperation | null {
  const result = activeOperationSchema.safeParse(value)
  if (!result.success || isAgentActiveOperationExpired(result.data)) return null
  return result.data
}

export function isAgentActiveOperationExpired(operation: AgentActiveOperation, now = new Date()) {
  return new Date(operation.expiresAt).getTime() <= now.getTime()
}

export function createAgentActiveOperation({
  sourceMessageId,
  sourceText,
  resolvedRecordDate,
  now = new Date(),
}: {
  sourceMessageId: string
  sourceText: string
  resolvedRecordDate: string | null
  now?: Date
}): AgentActiveOperation {
  const timestamp = now.toISOString()
  return {
    version: 1,
    id: crypto.randomUUID(),
    kind: "record_action",
    state: "collecting",
    sourceMessageId,
    sourceText,
    resolvedRecordDate,
    toolCallIds: [],
    createdAt: timestamp,
    updatedAt: timestamp,
    expiresAt: new Date(now.getTime() + ACTIVE_OPERATION_TTL_MS).toISOString(),
  }
}

export function continueAgentActiveOperation({
  operation,
  text,
  localDate,
  relation,
  now = new Date(),
}: {
  operation: AgentActiveOperation
  text: string
  localDate: string
  relation: Extract<AgentOperationRelation, "continue" | "modify">
  now?: Date
}): AgentActiveOperation {
  const date = resolveOperationDate(text, localDate)
  return {
    ...operation,
    state: "collecting",
    sourceText:
      relation === "modify"
        ? `${operation.sourceText}\n用户补充：${text}`.slice(0, 2000)
        : operation.sourceText,
    resolvedRecordDate: date.hasDateReference ? date.resolvedDate : operation.resolvedRecordDate,
    updatedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + ACTIVE_OPERATION_TTL_MS).toISOString(),
  }
}

export function updateAgentActiveOperation(
  operation: AgentActiveOperation,
  update: {
    state: AgentActiveOperation["state"]
    toolCallIds?: string[]
  },
  now = new Date()
): AgentActiveOperation {
  return {
    ...operation,
    state: update.state,
    toolCallIds: update.toolCallIds ?? operation.toolCallIds,
    updatedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + ACTIVE_OPERATION_TTL_MS).toISOString(),
  }
}

function parseRawInput(value: unknown) {
  if (typeof value !== "string") return value
  try {
    return JSON.parse(value) as unknown
  } catch {
    return null
  }
}

function getRecordDate(value: unknown) {
  if (typeof value !== "object" || value === null) return null
  const input = value as Record<string, unknown>
  const date = input.occurredOn ?? input.recordedOn
  return typeof date === "string" && isDateKey(date) ? date : null
}

export function recoverAgentActiveOperation(
  messages: AgentUIMessage[],
  now = new Date()
): AgentActiveOperation | null {
  for (let messageIndex = messages.length - 1; messageIndex >= 0; messageIndex -= 1) {
    const message = messages[messageIndex]
    if (message.role !== "assistant") continue

    for (let partIndex = message.parts.length - 1; partIndex >= 0; partIndex -= 1) {
      const part = message.parts[partIndex]
      if (!isToolUIPart(part) || part.state !== "output-error" || part.approval) continue
      if (
        part.type !== "tool-createAccountingTransaction" &&
        part.type !== "tool-recordCheckin" &&
        part.type !== "tool-updateGoalProgress"
      ) {
        continue
      }

      const recordDate = getRecordDate(part.input ?? parseRawInput(part.rawInput))
      if (!recordDate) continue
      const earlierMessages = messages.slice(0, messageIndex).reverse()
      const source =
        earlierMessages.find((candidate) => {
          if (candidate.role !== "user" || candidate.metadata?.scope !== "record_action") {
            return false
          }
          const text = candidate.parts
            .flatMap((sourcePart) => (sourcePart.type === "text" ? [sourcePart.text] : []))
            .join("\n")
            .trim()
          return text.length > 0 && !CONTINUATION_ONLY_PATTERN.test(text)
        }) ?? earlierMessages.find((candidate) => candidate.role === "user")
      if (!source) continue
      const sourceText = source.parts
        .flatMap((sourcePart) => (sourcePart.type === "text" ? [sourcePart.text] : []))
        .join("\n")
        .trim()
      if (!sourceText) continue

      return updateAgentActiveOperation(
        createAgentActiveOperation({
          sourceMessageId: source.id,
          sourceText,
          resolvedRecordDate: recordDate,
          now,
        }),
        { state: "generation_failed", toolCallIds: [part.toolCallId] },
        now
      )
    }
  }
  return null
}
