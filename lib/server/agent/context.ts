import type { SupabaseClient } from "@supabase/supabase-js"
import { generateText, Output } from "ai"
import { z } from "zod"

import {
  addAgentUsage,
  loadAgentContextMessages,
  loadPendingAgentMessages,
  updateAgentSummary,
  type AgentConversation,
  type StoredAgentMessage,
} from "@/lib/server/agent/history"
import { getAgentModel } from "@/lib/server/agent/model"
import type { AgentConversationSummary, AgentUIMessage } from "@/types/agent"

const RECENT_MESSAGE_COUNT = 24
const COMPACT_AFTER_COUNT = 40
const KEEP_AFTER_COMPACTION = 16

const summarySchema = z.object({
  conversationSummary: z.string().max(2000),
  stablePreferences: z.array(z.string().max(200)).max(20),
  ongoingTopics: z.array(z.string().max(200)).max(20),
  emotionalContext: z.string().max(500),
  recordReferences: z.array(z.string().max(300)).max(30),
})

function mergeStoredMessages(...groups: StoredAgentMessage[][]) {
  const byPosition = new Map<number, StoredAgentMessage>()
  for (const message of groups.flat()) byPosition.set(message.position, message)
  return [...byPosition.values()].sort((a, b) => a.position - b.position)
}

export async function loadAgentModelContext(
  supabase: SupabaseClient,
  conversation: AgentConversation,
  userId: string
) {
  const [unsummarized, pending] = await Promise.all([
    loadAgentContextMessages(
      supabase,
      conversation.id,
      userId,
      conversation.summaryThroughPosition
    ),
    loadPendingAgentMessages(supabase, conversation.id, userId),
  ])
  const recent = unsummarized.slice(-RECENT_MESSAGE_COUNT)
  return mergeStoredMessages(recent, pending).map((entry) => entry.message)
}

export function appendAgentModelMessage(
  messages: AgentUIMessage[],
  incoming: AgentUIMessage
): AgentUIMessage[] {
  return [...messages, incoming].slice(-RECENT_MESSAGE_COUNT)
}

export function messagesAsText(messages: AgentUIMessage[], limit = 8) {
  return messages
    .slice(-limit)
    .map((message) => {
      const text = message.parts
        .flatMap((part) => (part.type === "text" ? [part.text] : []))
        .join(" ")
      return `${message.role}: ${text}`
    })
    .filter((line) => !line.endsWith(": "))
    .join("\n")
}

export async function maybeCompactAgentContext(
  supabase: SupabaseClient,
  conversation: AgentConversation,
  userId: string
) {
  const entries = await loadAgentContextMessages(
    supabase,
    conversation.id,
    userId,
    conversation.summaryThroughPosition
  )
  if (entries.length <= COMPACT_AFTER_COUNT) return

  let compactCount = entries.length - KEEP_AFTER_COMPACTION
  const firstPendingIndex = entries.findIndex((entry) => entry.hasPendingApproval)
  if (firstPendingIndex >= 0) compactCount = Math.min(compactCount, firstPendingIndex)
  const activeOperationIndex = conversation.activeOperation
    ? entries.findIndex(
        (entry) => entry.message.metadata?.operationId === conversation.activeOperation?.id
      )
    : -1
  if (activeOperationIndex >= 0) compactCount = Math.min(compactCount, activeOperationIndex)
  if (compactCount < 8) return

  const compactedEntries = entries.slice(0, compactCount)
  const transcript = JSON.stringify(compactedEntries.map((entry) => entry.message)).slice(0, 40_000)
  const result = await generateText({
    model: getAgentModel("summary"),
    output: Output.object({ schema: summarySchema }),
    maxOutputTokens: 1200,
    temperature: 0,
    system: `压缩“记了么”聊天历史。只保留后续理解用户生活记录所必需的事实：已经确认成功的记录、稳定偏好、持续话题、必要的情绪背景和明确提到的记录对象。不要保留密钥、内部实现、模型推理或未经确认的拟写入内容。不要把猜测写成事实。`,
    prompt: JSON.stringify({ previousSummary: conversation.contextSummary, transcript }),
  })
  const summary: AgentConversationSummary = {
    ...result.output,
    generatedAt: new Date().toISOString(),
  }
  const throughPosition = compactedEntries.at(-1)?.position
  if (throughPosition === undefined) return

  await updateAgentSummary(supabase, conversation.id, userId, summary, throughPosition)
  await addAgentUsage(
    supabase,
    conversation.id,
    userId,
    result.usage.inputTokens ?? 0,
    result.usage.outputTokens ?? 0
  )
}
