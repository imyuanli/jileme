import type { UIMessage } from "ai"

import type { AccountingOverview, AccountingTransaction, AccountingType } from "@/types/accounting"
import type { CheckinItem } from "@/types/checkins"
import type { GoalItem } from "@/types/goals"
import type { HomeDayData } from "@/types/home"

export const AGENT_SCOPES = [
  "record_action",
  "records_query",
  "product_help",
  "life_reflection",
  "emotional_support",
  "record_related_banter",
  "out_of_scope",
  "safety_sensitive",
] as const

export type AgentScope = (typeof AGENT_SCOPES)[number]

export const AGENT_OPERATION_RELATIONS = ["new", "continue", "modify", "unrelated"] as const

export type AgentOperationRelation = (typeof AGENT_OPERATION_RELATIONS)[number]

export const AGENT_ACTIVE_OPERATION_STATES = [
  "collecting",
  "awaiting_confirmation",
  "generation_failed",
  "execution_failed",
] as const

export type AgentActiveOperationState = (typeof AGENT_ACTIVE_OPERATION_STATES)[number]

export type AgentActiveOperation = {
  version: 1
  id: string
  kind: "record_action"
  state: AgentActiveOperationState
  sourceMessageId: string
  sourceText: string
  resolvedRecordDate: string | null
  toolCallIds: string[]
  createdAt: string
  updatedAt: string
  expiresAt: string
}

export type AgentMessageMetadata = {
  scope?: AgentScope
  createdAt?: string
  operationId?: string
}

export type AgentTools = {
  listRecordOptions: {
    input: { date: string }
    output: { checkins: CheckinItem[]; goals: GoalItem[] }
  }
  getDayRecords: {
    input: { date: string }
    output: HomeDayData
  }
  getAccountingMonth: {
    input: { month: string }
    output: AccountingOverview
  }
  createAccountingTransaction: {
    input: {
      type: AccountingType
      amountCents: number
      category: string
      note: string
      occurredOn: string
    }
    output: AccountingTransaction
  }
  recordCheckin: {
    input: { itemId: string; occurredOn: string }
    output: { item: CheckinItem; thresholdReached: boolean }
  }
  updateGoalProgress: {
    input: { goalId: string; value: number; note: string; recordedOn: string }
    output: { updated: true }
  }
}

export type AgentUIMessage = UIMessage<AgentMessageMetadata, never, AgentTools>

export type AgentConversationSummary = {
  conversationSummary: string
  stablePreferences: string[]
  ongoingTopics: string[]
  emotionalContext: string
  recordReferences: string[]
  generatedAt: string
}

export type AgentHistoryPage = {
  messages: AgentUIMessage[]
  nextCursor: string | null
  hasMore: boolean
}

export type AgentClientContext = {
  localDate: string
  timeZone: string
}

export type AgentChatRequest = {
  message: AgentUIMessage
  clientContext: AgentClientContext
}
