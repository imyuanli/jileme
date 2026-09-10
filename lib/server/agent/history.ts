import type { SupabaseClient } from "@supabase/supabase-js"
import { isToolUIPart } from "ai"

import { parseAgentActiveOperation } from "@/lib/server/agent/operation"
import type {
  AgentActiveOperation,
  AgentConversationSummary,
  AgentHistoryPage,
  AgentMessageMetadata,
  AgentUIMessage,
} from "@/types/agent"

export type AgentConversation = {
  id: string
  contextSummary: AgentConversationSummary | null
  summaryThroughPosition: number
  activeOperation: AgentActiveOperation | null
  activeOperationVersion: number
}

export type StoredAgentMessage = {
  position: number
  message: AgentUIMessage
  status: "streaming" | "completed" | "failed"
  hasPendingApproval: boolean
}

type ConversationRow = {
  id: string
  context_summary: AgentConversationSummary | Record<string, never>
  summary_through_position: number
  active_operation: unknown
  active_operation_version: number
}

type MessageRow = {
  position: number
  ui_message_id: string
  role: "user" | "assistant"
  parts: AgentUIMessage["parts"]
  metadata: AgentMessageMetadata
  status: StoredAgentMessage["status"]
  has_pending_approval: boolean
}

function hasSummary(value: ConversationRow["context_summary"]): value is AgentConversationSummary {
  return "conversationSummary" in value
}

function mapConversation(row: ConversationRow): AgentConversation {
  const activeOperation = parseAgentActiveOperation(row.active_operation)
  if (row.active_operation && !activeOperation) {
    console.warn("[agent/history] ignored invalid or expired active operation")
  }
  return {
    id: row.id,
    contextSummary: hasSummary(row.context_summary) ? row.context_summary : null,
    summaryThroughPosition: Number(row.summary_through_position),
    activeOperation,
    activeOperationVersion: Number(row.active_operation_version),
  }
}

function mapMessage(row: MessageRow): StoredAgentMessage {
  return {
    position: Number(row.position),
    status: row.status,
    hasPendingApproval: row.has_pending_approval,
    message: {
      id: row.ui_message_id,
      role: row.role,
      parts: row.parts,
      metadata: row.metadata,
    },
  }
}

function stripPrivateFields(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripPrivateFields)
  if (typeof value !== "object" || value === null) return value

  return Object.fromEntries(
    Object.entries(value)
      .filter(
        ([key]) =>
          ![
            "providerMetadata",
            "callProviderMetadata",
            "resultProviderMetadata",
            "reasoning",
            "reasoningContent",
          ].includes(key)
      )
      .map(([key, nested]) => [key, stripPrivateFields(nested)])
  )
}

export function sanitizeAgentMessage(message: AgentUIMessage): AgentUIMessage {
  if (message.id.length < 1 || message.id.length > 120) {
    throw new Error("聊天消息标识无效")
  }
  const role = message.role === "assistant" ? "assistant" : "user"
  const parts = message.parts.flatMap((part) => {
    if (part.type === "reasoning" || part.type === "reasoning-file") return []
    if (role === "user" && part.type !== "text") return []
    if (role === "assistant" && part.type !== "text" && part.type !== "dynamic-tool") {
      if (!part.type.startsWith("tool-")) return []
    }
    return [stripPrivateFields(part) as AgentUIMessage["parts"][number]]
  })

  const metadata = message.metadata
    ? {
        scope: message.metadata.scope,
        createdAt: message.metadata.createdAt,
        operationId: message.metadata.operationId,
      }
    : undefined

  return { id: message.id, role, parts, metadata }
}

function hasPendingApproval(message: AgentUIMessage) {
  return message.parts.some(
    (part) =>
      (part.type.startsWith("tool-") || part.type === "dynamic-tool") &&
      "state" in part &&
      part.state === "approval-requested"
  )
}

export async function getOrCreateAgentConversation(
  supabase: SupabaseClient,
  userId: string
): Promise<AgentConversation> {
  const { data, error } = await supabase
    .from("agent_conversations")
    .upsert({ user_id: userId }, { onConflict: "user_id" })
    .select("id,context_summary,summary_through_position,active_operation,active_operation_version")
    .single()

  if (error || !data) throw new Error("初始化聊天失败")
  return mapConversation(data as ConversationRow)
}

export async function listAgentMessages(
  supabase: SupabaseClient,
  userId: string,
  beforePosition?: number,
  limit = 30
): Promise<AgentHistoryPage> {
  const { data: conversation, error: conversationError } = await supabase
    .from("agent_conversations")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle()
  if (conversationError) throw new Error("读取聊天失败")
  if (!conversation) return { messages: [], nextCursor: null, hasMore: false }

  let query = supabase
    .from("agent_messages")
    .select("position,ui_message_id,role,parts,metadata,status,has_pending_approval")
    .eq("conversation_id", conversation.id)
    .eq("user_id", userId)
    .order("position", { ascending: false })
    .limit(limit + 1)
  if (beforePosition !== undefined) query = query.lt("position", beforePosition)

  const { data, error } = await query
  if (error) throw new Error("读取聊天失败")
  const rows = data as MessageRow[]
  const hasMore = rows.length > limit
  const page = rows.slice(0, limit).reverse().map(mapMessage)

  return {
    messages: page.map((entry) => entry.message),
    nextCursor: hasMore && page.length > 0 ? String(page[0].position) : null,
    hasMore,
  }
}

export async function loadAgentContextMessages(
  supabase: SupabaseClient,
  conversationId: string,
  userId: string,
  afterPosition: number
) {
  const { data, error } = await supabase
    .from("agent_messages")
    .select("position,ui_message_id,role,parts,metadata,status,has_pending_approval")
    .eq("conversation_id", conversationId)
    .eq("user_id", userId)
    .gt("position", afterPosition)
    .order("position", { ascending: true })
    .limit(200)
  if (error) throw new Error("读取聊天上下文失败")
  return (data as MessageRow[]).map(mapMessage)
}

export async function loadPendingAgentMessages(
  supabase: SupabaseClient,
  conversationId: string,
  userId: string
) {
  const { data, error } = await supabase
    .from("agent_messages")
    .select("position,ui_message_id,role,parts,metadata,status,has_pending_approval")
    .eq("conversation_id", conversationId)
    .eq("user_id", userId)
    .eq("has_pending_approval", true)
    .order("position", { ascending: true })
  if (error) throw new Error("读取待确认操作失败")
  return (data as MessageRow[]).map(mapMessage)
}

export async function getAgentMessage(
  supabase: SupabaseClient,
  conversationId: string,
  userId: string,
  messageId: string
) {
  const { data, error } = await supabase
    .from("agent_messages")
    .select("position,ui_message_id,role,parts,metadata,status,has_pending_approval")
    .eq("conversation_id", conversationId)
    .eq("user_id", userId)
    .eq("ui_message_id", messageId)
    .maybeSingle()
  if (error) throw new Error("读取确认操作失败")
  return data ? mapMessage(data as MessageRow) : null
}

export function mergeAgentApprovalResponses(
  stored: AgentUIMessage,
  incoming: AgentUIMessage
): AgentUIMessage {
  const responses = new Map(
    incoming.parts.flatMap((part) => {
      if (!isToolUIPart(part) || part.state !== "approval-responded") {
        return []
      }
      return [[part.toolCallId, part] as const]
    })
  )

  return {
    ...stored,
    parts: stored.parts.map((part) => {
      if (!isToolUIPart(part) || part.state !== "approval-requested") {
        return part
      }

      const response = responses.get(part.toolCallId)
      if (!response || response.type !== part.type || response.approval.id !== part.approval.id) {
        return part
      }
      return {
        ...part,
        state: "approval-responded",
        approval: {
          ...part.approval,
          approved: response.approval.approved,
          reason: response.approval.reason,
        },
      } as AgentUIMessage["parts"][number]
    }),
  }
}

export function retryFailedAgentApproval(
  stored: AgentUIMessage,
  incoming: AgentUIMessage
): AgentUIMessage {
  const retries = new Map(
    incoming.parts.flatMap((part) => {
      if (!isToolUIPart(part) || part.state !== "output-error" || !part.approval?.approved) {
        return []
      }
      return [[part.toolCallId, part] as const]
    })
  )

  return {
    ...stored,
    parts: stored.parts.map((part) => {
      if (!isToolUIPart(part) || part.state !== "output-error" || !part.approval?.approved) {
        return part
      }

      const retry = retries.get(part.toolCallId)
      if (!retry || retry.type !== part.type || retry.approval?.id !== part.approval.id) {
        return part
      }
      return {
        ...part,
        state: "approval-responded",
        errorText: undefined,
        approval: part.approval,
      } as AgentUIMessage["parts"][number]
    }),
  }
}

export function settleAgentToolPart(
  message: AgentUIMessage,
  toolCallId: string,
  settlement:
    | { state: "output-available"; output: unknown }
    | { state: "output-error"; errorText: string }
    | { state: "output-denied" }
): AgentUIMessage {
  return {
    ...message,
    parts: message.parts.map((part) => {
      if (
        !isToolUIPart(part) ||
        part.toolCallId !== toolCallId ||
        part.state !== "approval-responded"
      ) {
        return part
      }

      if (settlement.state === "output-available") {
        return {
          ...part,
          state: settlement.state,
          output: settlement.output,
        } as AgentUIMessage["parts"][number]
      }
      if (settlement.state === "output-error") {
        return {
          ...part,
          state: settlement.state,
          errorText: settlement.errorText,
        } as AgentUIMessage["parts"][number]
      }
      return {
        ...part,
        state: settlement.state,
      } as AgentUIMessage["parts"][number]
    }),
  }
}

export async function saveAgentMessage(
  supabase: SupabaseClient,
  conversationId: string,
  userId: string,
  message: AgentUIMessage,
  options?: {
    metadata?: AgentMessageMetadata
    status?: StoredAgentMessage["status"]
    inputTokens?: number
    outputTokens?: number
  }
) {
  const safeMessage = sanitizeAgentMessage(message)
  const metadata = options?.metadata ?? safeMessage.metadata ?? {}
  const { data, error } = await supabase
    .from("agent_messages")
    .upsert(
      {
        conversation_id: conversationId,
        user_id: userId,
        ui_message_id: safeMessage.id,
        role: safeMessage.role,
        parts: safeMessage.parts,
        metadata,
        status: options?.status ?? "completed",
        has_pending_approval: hasPendingApproval(safeMessage),
        input_tokens: options?.inputTokens ?? 0,
        output_tokens: options?.outputTokens ?? 0,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "conversation_id,ui_message_id" }
    )
    .select("position,ui_message_id,role,parts,metadata,status,has_pending_approval")
    .single()
  if (error || !data) throw new Error("保存聊天失败", { cause: error })

  const { error: touchError } = await supabase
    .from("agent_conversations")
    .update({ last_message_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", conversationId)
    .eq("user_id", userId)
  if (touchError) throw new Error("更新聊天状态失败", { cause: touchError })
  return mapMessage(data as MessageRow)
}

export async function updateAgentSummary(
  supabase: SupabaseClient,
  conversationId: string,
  userId: string,
  summary: AgentConversationSummary,
  throughPosition: number
) {
  const { error } = await supabase
    .from("agent_conversations")
    .update({
      context_summary: summary,
      summary_through_position: throughPosition,
      updated_at: new Date().toISOString(),
    })
    .eq("id", conversationId)
    .eq("user_id", userId)
  if (error) throw new Error("保存聊天摘要失败")
}

export async function saveAgentActiveOperation(
  supabase: SupabaseClient,
  conversationId: string,
  expectedVersion: number,
  activeOperation: AgentActiveOperation | null
) {
  const { data, error } = await supabase.rpc("set_agent_active_operation", {
    p_conversation_id: conversationId,
    p_expected_version: expectedVersion,
    p_active_operation: activeOperation,
  })
  if (error) throw new Error("保存当前记录状态失败", { cause: error })
  if (data === null) return null
  const nextVersion = typeof data === "number" ? data : Number(data)
  if (!Number.isSafeInteger(nextVersion) || nextVersion < 0) {
    throw new Error("当前记录状态版本无效")
  }
  return nextVersion
}

export async function addAgentUsage(
  supabase: SupabaseClient,
  conversationId: string,
  userId: string,
  inputTokens: number,
  outputTokens: number
) {
  if (inputTokens <= 0 && outputTokens <= 0) return
  await supabase.rpc("increment_agent_usage", {
    p_conversation_id: conversationId,
    p_input_tokens: Math.max(0, inputTokens),
    p_output_tokens: Math.max(0, outputTokens),
  })
}
