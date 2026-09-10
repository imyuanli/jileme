import { cookies } from "next/headers"
import {
  consumeStream,
  convertToModelMessages,
  createIdGenerator,
  createUIMessageStream,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
  validateUIMessages,
  type ToolUIPart,
} from "ai"

import { isDateKey } from "@/lib/date-key"
import { badRequest, fail, unauthorized } from "@/lib/response"
import {
  appendAgentModelMessage,
  loadAgentModelContext,
  maybeCompactAgentContext,
  messagesAsText,
} from "@/lib/server/agent/context"
import {
  addAgentUsage,
  getAgentMessage,
  getOrCreateAgentConversation,
  loadPendingAgentMessages,
  mergeAgentApprovalResponses,
  retryFailedAgentApproval,
  sanitizeAgentMessage,
  saveAgentActiveOperation,
  saveAgentMessage,
  settleAgentToolPart,
} from "@/lib/server/agent/history"
import { assertAgentEnabled, getAgentModel, getToolApprovalSecret } from "@/lib/server/agent/model"
import {
  continueAgentActiveOperation,
  createAgentActiveOperation,
  recoverAgentActiveOperation,
  resolveOperationDate,
  updateAgentActiveOperation,
} from "@/lib/server/agent/operation"
import {
  createAgentInstructions,
  OUT_OF_SCOPE_REPLY,
  SAFETY_REPLY,
} from "@/lib/server/agent/prompts"
import { classifyAgentScope } from "@/lib/server/agent/scope"
import {
  AGENT_READ_TOOLS,
  AGENT_RECORD_TOOLS,
  AGENT_WRITE_TOOL_APPROVAL,
  createAgentHistoryValidationTools,
  createAgentTools,
  executeAgentWriteTool,
  isAgentWriteToolName,
  type AgentWriteToolName,
} from "@/lib/server/agent/tools"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type {
  AgentActiveOperation,
  AgentChatRequest,
  AgentMessageMetadata,
  AgentOperationRelation,
  AgentScope,
  AgentTools,
  AgentUIMessage,
} from "@/types/agent"

const STREAM_HEADERS = {
  "Content-Type": "application/octet-stream",
  "Content-Encoding": "none",
}

const generateAgentMessageId = createIdGenerator({ prefix: "agent-msg", size: 24 })

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function isValidTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat("zh-CN", { timeZone: value }).format()
    return true
  } catch {
    return false
  }
}

function getDateInTimeZone(timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date())
  const year = parts.find((part) => part.type === "year")?.value
  const month = parts.find((part) => part.type === "month")?.value
  const day = parts.find((part) => part.type === "day")?.value

  if (!year || !month || !day) throw new Error("无法确定用户本地日期")
  return `${year}-${month}-${day}`
}

function parseChatRequest(value: unknown): AgentChatRequest | null {
  if (!isObject(value) || !isObject(value.message) || !isObject(value.clientContext)) return null
  const { message, clientContext } = value
  if (
    typeof message.id !== "string" ||
    message.id.length < 1 ||
    message.id.length > 120 ||
    (message.role !== "user" && message.role !== "assistant") ||
    !Array.isArray(message.parts) ||
    message.parts.length > 30 ||
    typeof clientContext.localDate !== "string" ||
    !isDateKey(clientContext.localDate) ||
    typeof clientContext.timeZone !== "string" ||
    clientContext.timeZone.length > 80 ||
    !isValidTimeZone(clientContext.timeZone)
  ) {
    return null
  }
  return value as AgentChatRequest
}

function getUserText(message: AgentUIMessage) {
  if (message.role !== "user") return null
  if (message.parts.some((part) => part.type !== "text")) return null
  const text = message.parts
    .flatMap((part) => (part.type === "text" ? [part.text] : []))
    .join("\n")
    .trim()
  return text.length >= 1 && text.length <= 2000 ? text : null
}

type AgentToolPart = ToolUIPart<AgentTools>

type ApprovalTask = {
  approved: boolean
  input: unknown
  toolCallId: string
  toolName: AgentWriteToolName
}

function activeToolsForScope(scope: AgentScope, canWriteRecord: boolean) {
  if (scope === "record_action") {
    return canWriteRecord ? [...AGENT_RECORD_TOOLS] : [...AGENT_READ_TOOLS]
  }
  if (
    scope === "records_query" ||
    scope === "life_reflection" ||
    scope === "record_related_banter"
  ) {
    return [...AGENT_READ_TOOLS]
  }
  return []
}

function isAgentToolPart(part: AgentUIMessage["parts"][number]): part is AgentToolPart {
  return part.type.startsWith("tool-")
}

function getToolName(part: AgentToolPart) {
  return part.type.slice("tool-".length)
}

function getApprovalTasks(message: AgentUIMessage): ApprovalTask[] {
  return message.parts.flatMap((part) => {
    if (!isAgentToolPart(part) || part.state !== "approval-responded") return []
    const toolName = getToolName(part)
    if (!isAgentWriteToolName(toolName)) return []
    return [
      {
        approved: part.approval.approved,
        input: part.input,
        toolCallId: part.toolCallId,
        toolName,
      },
    ]
  })
}

function hasPendingApproval(message: AgentUIMessage) {
  return message.parts.some((part) => isAgentToolPart(part) && part.state === "approval-requested")
}

function getIncomingApprovalIds(message: AgentUIMessage) {
  return new Set(
    message.parts.flatMap((part) => {
      if (!isAgentToolPart(part) || !("approval" in part) || !part.approval) return []
      return [part.approval.id]
    })
  )
}

function getReplayParts(stored: AgentUIMessage, incoming: AgentUIMessage) {
  const incomingApprovalIds = getIncomingApprovalIds(incoming)
  return stored.parts.flatMap((part) => {
    if (
      !isAgentToolPart(part) ||
      !("approval" in part) ||
      !part.approval ||
      !incomingApprovalIds.has(part.approval.id) ||
      (part.state !== "output-available" &&
        part.state !== "output-error" &&
        part.state !== "output-denied")
    ) {
      return []
    }
    const toolName = getToolName(part)
    return isAgentWriteToolName(toolName) ? [part] : []
  })
}

function logAgentError(stage: string, error: unknown) {
  console.error(`[agent/chat] ${stage}`, error)
}

async function persistResponse({
  supabase,
  conversationId,
  userId,
  responseMessage,
  scope,
  status,
  inputTokens = 0,
  outputTokens = 0,
}: {
  supabase: ReturnType<typeof createClient>
  conversationId: string
  userId: string
  responseMessage: AgentUIMessage
  scope: AgentScope
  status: "completed" | "failed"
  inputTokens?: number
  outputTokens?: number
}) {
  await saveAgentMessage(supabase, conversationId, userId, responseMessage, {
    metadata: {
      scope,
      createdAt: responseMessage.metadata?.createdAt ?? new Date().toISOString(),
      operationId: responseMessage.metadata?.operationId,
    },
    status,
    inputTokens,
    outputTokens,
  })
  await addAgentUsage(supabase, conversationId, userId, inputTokens, outputTokens)
}

async function replaceActiveOperation({
  supabase,
  conversation,
  activeOperation,
}: {
  supabase: ReturnType<typeof createClient>
  conversation: Awaited<ReturnType<typeof getOrCreateAgentConversation>>
  activeOperation: AgentActiveOperation | null
}) {
  const nextVersion = await saveAgentActiveOperation(
    supabase,
    conversation.id,
    conversation.activeOperationVersion,
    activeOperation
  )
  if (nextVersion === null) return false
  conversation.activeOperation = activeOperation
  conversation.activeOperationVersion = nextVersion
  return true
}

function getGeneratedOperationUpdate(
  responseMessage: AgentUIMessage,
  activeOperation: AgentActiveOperation
) {
  const writeParts = responseMessage.parts.filter(
    (part): part is AgentToolPart =>
      isAgentToolPart(part) && isAgentWriteToolName(getToolName(part))
  )
  const failedToolCallIds = writeParts
    .filter((part) => part.state === "output-error" && !part.approval)
    .map((part) => part.toolCallId)
  if (failedToolCallIds.length > 0) {
    return updateAgentActiveOperation(activeOperation, {
      state: "generation_failed",
      toolCallIds: failedToolCallIds,
    })
  }

  const pendingToolCallIds = writeParts
    .filter((part) => part.state === "approval-requested")
    .map((part) => part.toolCallId)
  if (pendingToolCallIds.length > 0) {
    return updateAgentActiveOperation(activeOperation, {
      state: "awaiting_confirmation",
      toolCallIds: pendingToolCallIds,
    })
  }

  return updateAgentActiveOperation(activeOperation, { state: "collecting", toolCallIds: [] })
}

function createLocalReply({
  text,
  metadata,
  originalMessages,
  onResponse,
}: {
  text: string
  metadata: AgentMessageMetadata
  originalMessages: AgentUIMessage[]
  onResponse: (message: AgentUIMessage) => Promise<void>
}) {
  const stream = createUIMessageStream<AgentUIMessage>({
    originalMessages,
    generateId: generateAgentMessageId,
    execute: ({ writer }) => {
      writer.write({ type: "message-metadata", messageMetadata: metadata })
      writer.write({ type: "text-start", id: "scope-reply" })
      writer.write({ type: "text-delta", id: "scope-reply", delta: text })
      writer.write({ type: "text-end", id: "scope-reply" })
      writer.setOutcome({ status: "completed" })
    },
    onError: () => "小记暂时没有组织好语言，请稍后再试。",
    onEnd: ({ responseMessage }) => onResponse(responseMessage),
  })
  return createUIMessageStreamResponse({
    stream,
    headers: STREAM_HEADERS,
    consumeSseStream: ({ stream: responseStream }) => consumeStream({ stream: responseStream }),
  })
}

function createApprovalReplay(parts: AgentToolPart[]) {
  const stream = createUIMessageStream<AgentUIMessage>({
    execute: ({ writer }) => {
      for (const part of parts) {
        if (part.state === "output-available") {
          writer.write({
            type: "tool-output-available",
            toolCallId: part.toolCallId,
            output: part.output,
          })
        } else if (part.state === "output-error") {
          writer.write({
            type: "tool-output-error",
            toolCallId: part.toolCallId,
            errorText: part.errorText,
          })
        } else if (part.state === "output-denied") {
          writer.write({ type: "tool-output-denied", toolCallId: part.toolCallId })
        }
      }
      writer.setOutcome({ status: "completed" })
    },
    onError: () => "小记暂时没有同步好记录状态，请稍后再试。",
  })

  return createUIMessageStreamResponse({
    stream,
    headers: STREAM_HEADERS,
    consumeSseStream: ({ stream: responseStream }) => consumeStream({ stream: responseStream }),
  })
}

function createApprovalExecution({
  supabase,
  conversation,
  userId,
  message,
  tasks,
}: {
  supabase: ReturnType<typeof createClient>
  conversation: Awaited<ReturnType<typeof getOrCreateAgentConversation>>
  userId: string
  message: AgentUIMessage
  tasks: ApprovalTask[]
}) {
  const stream = createUIMessageStream<AgentUIMessage>({
    execute: async ({ writer }) => {
      let settledMessage = message
      let executionFailed = false
      const chunks: Array<
        | { type: "tool-output-available"; toolCallId: string; output: unknown }
        | { type: "tool-output-error"; toolCallId: string; errorText: string }
        | { type: "tool-output-denied"; toolCallId: string }
      > = []

      for (const task of tasks) {
        if (!task.approved) {
          settledMessage = settleAgentToolPart(settledMessage, task.toolCallId, {
            state: "output-denied",
          })
          chunks.push({ type: "tool-output-denied", toolCallId: task.toolCallId })
          continue
        }

        try {
          const output = await executeAgentWriteTool({
            supabase,
            userId,
            toolName: task.toolName,
            input: task.input,
            toolCallId: task.toolCallId,
          })
          settledMessage = settleAgentToolPart(settledMessage, task.toolCallId, {
            state: "output-available",
            output,
          })
          chunks.push({ type: "tool-output-available", toolCallId: task.toolCallId, output })
        } catch (error) {
          executionFailed = true
          logAgentError(`failed to execute ${task.toolName}`, error)
          const errorText = "记录失败，请稍后重试"
          settledMessage = settleAgentToolPart(settledMessage, task.toolCallId, {
            state: "output-error",
            errorText,
          })
          chunks.push({ type: "tool-output-error", toolCallId: task.toolCallId, errorText })
        }
      }

      try {
        await saveAgentMessage(supabase, conversation.id, userId, settledMessage, {
          metadata: settledMessage.metadata,
        })
      } catch (error) {
        logAgentError("failed to persist approval result", error)
      }

      if (
        conversation.activeOperation &&
        message.metadata?.operationId === conversation.activeOperation.id
      ) {
        const generationFailedToolCallIds = settledMessage.parts.flatMap((part) =>
          isAgentToolPart(part) &&
          isAgentWriteToolName(getToolName(part)) &&
          part.state === "output-error" &&
          !part.approval
            ? [part.toolCallId]
            : []
        )
        const nextOperation = executionFailed
          ? updateAgentActiveOperation(conversation.activeOperation, {
              state: "execution_failed",
              toolCallIds: tasks.map((task) => task.toolCallId),
            })
          : generationFailedToolCallIds.length > 0
            ? updateAgentActiveOperation(conversation.activeOperation, {
                state: "generation_failed",
                toolCallIds: generationFailedToolCallIds,
              })
            : null
        try {
          if (
            !(await replaceActiveOperation({
              supabase,
              conversation,
              activeOperation: nextOperation,
            }))
          ) {
            logAgentError("approval active operation version conflict", new Error("版本冲突"))
          }
        } catch (error) {
          logAgentError("failed to update active operation after approval", error)
        }
      }

      for (const chunk of chunks) writer.write(chunk)
      writer.setOutcome({ status: "completed" })

      try {
        await maybeCompactAgentContext(supabase, conversation, userId)
      } catch (error) {
        logAgentError("failed to compact after approval", error)
      }
    },
    onError: () => "小记暂时没有同步好记录状态，请稍后再试。",
  })

  return createUIMessageStreamResponse({
    stream,
    headers: STREAM_HEADERS,
    consumeSseStream: ({ stream: responseStream }) => consumeStream({ stream: responseStream }),
  })
}

export async function POST(request: Request) {
  try {
    assertAgentEnabled()
    const body = parseChatRequest(await request.json())
    if (!body) return badRequest("聊天内容不正确")

    const supabase = createClient(await cookies())
    const user = await getCurrentUser(supabase)
    if (!user) return unauthorized()

    const conversation = await getOrCreateAgentConversation(supabase, user.id)
    const effectiveLocalDate = getDateInTimeZone(body.clientContext.timeZone)
    let incoming = sanitizeAgentMessage(body.message)
    let scope: AgentScope
    let operationRelation: AgentOperationRelation = "unrelated"
    let activeOperation = conversation.activeOperation
    let tools: ReturnType<typeof createAgentTools>
    let previousContext: AgentUIMessage[] | undefined

    if (incoming.role === "user") {
      const text = getUserText(incoming)
      if (!text) return badRequest("请输入 1 至 2000 个字的文字内容")
      const pending = await loadPendingAgentMessages(supabase, conversation.id, user.id)
      if (pending.length > 0) return badRequest("请先确认或取消待处理的记录")

      previousContext = await loadAgentModelContext(supabase, conversation, user.id)
      activeOperation ??= recoverAgentActiveOperation(previousContext)

      const classification =
        activeOperation?.sourceMessageId === incoming.id
          ? { scope: "record_action" as const, relation: "continue" as const }
          : await classifyAgentScope({
              input: text,
              recentContext: messagesAsText(previousContext),
              summary: conversation.contextSummary,
              activeOperation,
            })
      scope = classification.scope
      operationRelation = classification.relation

      if (scope === "record_action") {
        if (
          activeOperation &&
          (operationRelation === "continue" || operationRelation === "modify")
        ) {
          activeOperation = continueAgentActiveOperation({
            operation: activeOperation,
            text,
            localDate: effectiveLocalDate,
            relation: operationRelation,
          })
        } else {
          operationRelation = "new"
          const date = resolveOperationDate(text, effectiveLocalDate)
          activeOperation = createAgentActiveOperation({
            sourceMessageId: incoming.id,
            sourceText: text,
            resolvedRecordDate: date.hasDateReference ? date.resolvedDate : effectiveLocalDate,
          })
        }
      } else {
        operationRelation = "unrelated"
        activeOperation = null
      }

      if (activeOperation || conversation.activeOperation) {
        const saved = await replaceActiveOperation({
          supabase,
          conversation,
          activeOperation,
        })
        if (!saved) return badRequest("当前记录状态已经变化，请重试")
      }
      incoming = {
        ...incoming,
        metadata: {
          scope,
          createdAt: new Date().toISOString(),
          operationId: activeOperation?.id,
        },
      }
      tools = createAgentTools(supabase, user.id, {
        recordDate: activeOperation?.resolvedRecordDate ?? null,
      })
    } else {
      const stored = await getAgentMessage(supabase, conversation.id, user.id, incoming.id)
      if (!stored || stored.message.role !== "assistant") {
        return badRequest("待确认操作不存在或已经处理")
      }

      const replayParts = getReplayParts(stored.message, incoming)
      if (replayParts.length > 0 && !stored.hasPendingApproval) {
        const retryMessage = retryFailedAgentApproval(stored.message, incoming)
        if (JSON.stringify(retryMessage.parts) === JSON.stringify(stored.message.parts)) {
          return createApprovalReplay(replayParts)
        }
        incoming = retryMessage
      } else {
        incoming = mergeAgentApprovalResponses(stored.message, incoming)
      }

      if (
        JSON.stringify(incoming.parts) === JSON.stringify(stored.message.parts) ||
        hasPendingApproval(incoming)
      ) {
        return badRequest("没有完整有效的确认结果")
      }

      const tasks = getApprovalTasks(incoming)
      if (tasks.length === 0) return badRequest("没有可执行的确认操作")
      return createApprovalExecution({
        supabase,
        conversation,
        userId: user.id,
        message: incoming,
        tasks,
      })
    }

    previousContext ??= await loadAgentModelContext(supabase, conversation, user.id)
    const modelContext = appendAgentModelMessage(previousContext, incoming)
    const validatedMessages = await validateUIMessages<AgentUIMessage>({
      messages: modelContext,
      tools: createAgentHistoryValidationTools(supabase, user.id),
    })
    await saveAgentMessage(supabase, conversation.id, user.id, incoming, {
      metadata: incoming.metadata,
    })

    if (scope === "out_of_scope" || scope === "safety_sensitive") {
      const text = scope === "safety_sensitive" ? SAFETY_REPLY : OUT_OF_SCOPE_REPLY
      const metadata = { scope, createdAt: new Date().toISOString() }
      return createLocalReply({
        text,
        metadata,
        originalMessages: validatedMessages,
        onResponse: async (responseMessage) => {
          try {
            await persistResponse({
              supabase,
              conversationId: conversation.id,
              userId: user.id,
              responseMessage,
              scope,
              status: "completed",
            })
            await maybeCompactAgentContext(supabase, conversation, user.id)
          } catch (error) {
            logAgentError("failed to persist local response", error)
          }
        },
      })
    }

    const assistantCreatedAt = new Date().toISOString()
    const result = streamText({
      model: getAgentModel("main"),
      instructions: createAgentInstructions({
        scope,
        localDate: effectiveLocalDate,
        timeZone: body.clientContext.timeZone,
        summary: conversation.contextSummary,
        activeOperation,
        operationRelation,
      }),
      messages: await convertToModelMessages(validatedMessages, { tools }),
      tools,
      activeTools: activeToolsForScope(scope, activeOperation?.resolvedRecordDate !== null),
      toolApproval: AGENT_WRITE_TOOL_APPROVAL,
      experimental_toolApprovalSecret: getToolApprovalSecret(),
      stopWhen: isStepCount(5),
      maxOutputTokens: 600,
      temperature: 0.4,
      providerOptions: {
        openai: { parallelToolCalls: true },
      },
    })

    const stream = toUIMessageStream<typeof tools, AgentUIMessage>({
      stream: result.stream,
      tools,
      originalMessages: validatedMessages,
      generateMessageId: generateAgentMessageId,
      sendReasoning: false,
      messageMetadata: () => ({
        scope,
        createdAt: assistantCreatedAt,
        operationId: activeOperation?.id,
      }),
      onError: () => "小记暂时没有响应，请稍后再试。",
      onEnd: async ({ responseMessage, outcome }) => {
        try {
          const usage = await result.usage
          await persistResponse({
            supabase,
            conversationId: conversation.id,
            userId: user.id,
            responseMessage,
            scope,
            status: outcome.status === "completed" ? "completed" : "failed",
            inputTokens: usage.inputTokens ?? 0,
            outputTokens: usage.outputTokens ?? 0,
          })
          if (activeOperation) {
            const nextOperation = getGeneratedOperationUpdate(responseMessage, activeOperation)
            if (
              await replaceActiveOperation({
                supabase,
                conversation,
                activeOperation: nextOperation,
              })
            ) {
              activeOperation = nextOperation
            } else {
              logAgentError("model active operation version conflict", new Error("版本冲突"))
            }
          }
          await maybeCompactAgentContext(supabase, conversation, user.id)
        } catch (error) {
          logAgentError("failed to persist model response", error)
        }
      },
    })

    return createUIMessageStreamResponse({
      stream,
      headers: STREAM_HEADERS,
      consumeSseStream: ({ stream: responseStream }) => consumeStream({ stream: responseStream }),
    })
  } catch (error) {
    if (error instanceof SyntaxError) return badRequest("请求内容不正确")
    logAgentError("request failed", error)
    return fail(undefined, "小记暂时不可用，请稍后再试")
  }
}
