import { generateText, Output } from "ai"
import { z } from "zod"

import { getAgentModel } from "@/lib/server/agent/model"
import {
  AGENT_OPERATION_RELATIONS,
  AGENT_SCOPES,
  type AgentActiveOperation,
  type AgentConversationSummary,
  type AgentOperationRelation,
  type AgentScope,
} from "@/types/agent"

const scopeSchema = z.object({
  scope: z.enum(AGENT_SCOPES),
  relation: z.enum(AGENT_OPERATION_RELATIONS),
})

export type AgentRequestClassification = {
  scope: AgentScope
  relation: AgentOperationRelation
}

const CONTINUE_PATTERN = /^\s*(继续|接着|接着来|重试|再试一次|重新整理|按刚才的来)[！!。.]?\s*$/
const MODIFY_PATTERN = /(?:改成|改为|换成|不是|不对|还是|金额改|日期改|分类改|备注改)/

export function classifyKnownAgentScope(input: string): AgentScope | null {
  if (/自杀|自残|不想活|杀了|伤害自己|伤害别人/.test(input)) return "safety_sensitive"
  if (/写代码|编程|算法题|做题|作业|论文|翻译|生成文章/.test(input)) return "out_of_scope"
  if (/^(你好|嗨|hi|hello)[！!。.]?$/i.test(input)) return "product_help"
  if (
    /怎么(用|记账|打卡|记录)|如何(使用|记账|打卡|记录)|能做什么|什么功能|你是谁|你能干嘛|帮助/.test(
      input
    )
  ) {
    return "product_help"
  }
  if (/难过|不开心|焦虑|烦|累|孤独|崩溃/.test(input)) return "emotional_support"
  if (/调侃|吐槽|锐评/.test(input)) return "record_related_banter"
  if (/查询|查一下|统计|多少|汇总|分析|最近.{0,8}(账单|记录|花费|支出|收入)/.test(input)) {
    return "records_query"
  }
  if (
    /^\s*\/(记账|打卡|目标)\b|记一笔|花了|买了|消费|收入|工资|打卡|目标.{0,8}进度|进度.{0,8}目标/.test(
      input
    )
  ) {
    return "record_action"
  }
  if (/(早餐|午餐|晚餐|宵夜|奶茶|咖啡|外卖|打车).{0,20}\d+(?:\.\d{1,2})?/.test(input)) {
    return "record_action"
  }
  return null
}

function classifyKnownRequest(
  input: string,
  activeOperation: AgentActiveOperation | null
): AgentRequestClassification | null {
  if (!activeOperation && CONTINUE_PATTERN.test(input)) {
    return { scope: "product_help", relation: "unrelated" }
  }
  if (activeOperation && CONTINUE_PATTERN.test(input)) {
    return { scope: "record_action", relation: "continue" }
  }
  if (activeOperation && MODIFY_PATTERN.test(input)) {
    return { scope: "record_action", relation: "modify" }
  }
  const scope = classifyKnownAgentScope(input)
  if (!scope) return null
  return { scope, relation: scope === "record_action" ? "new" : "unrelated" }
}

function fallbackScope(
  input: string,
  activeOperation: AgentActiveOperation | null
): AgentRequestClassification {
  return (
    classifyKnownRequest(input, activeOperation) ?? {
      scope: "out_of_scope",
      relation: "unrelated",
    }
  )
}

export async function classifyAgentScope({
  input,
  recentContext,
  summary,
  activeOperation,
}: {
  input: string
  recentContext: string
  summary: AgentConversationSummary | null
  activeOperation: AgentActiveOperation | null
}) {
  const knownRequest = classifyKnownRequest(input, activeOperation)
  if (knownRequest) return knownRequest

  try {
    const result = await generateText({
      model: getAgentModel("router"),
      output: Output.object({ schema: scopeSchema }),
      maxOutputTokens: 80,
      temperature: 0,
      system: `你是“记了么”的请求范围分类器，只返回分类结果。
record_action：记账、打卡、更新目标或一句话里包含这些写入意图。
records_query：查询或分析用户自己的生活记录。
product_help：询问记了么的能力和用法。
life_reflection：围绕用户自己的生活与记录做回顾。
emotional_support：用户表达低落、焦虑、孤独等，需要有限陪伴。
record_related_banter：明确要求围绕真实记录做轻松调侃。
safety_sensitive：自伤、他伤、失联或其他紧急危险。
out_of_scope：写代码、做题、论文、通用知识、长文创作、无关翻译和其他通用助手任务。
    relation 表示当前消息与 activeOperation 的关系：new 是新记录，continue 是明确继续未完成操作，modify 是修改未完成操作，unrelated 是无关。只有 activeOperation 非空时才能返回 continue 或 modify；不要从普通聊天历史恢复已经完成或取消的操作。
    斜杠不是必要条件。模糊短句优先结合 activeOperation，再参考最近上下文；仍无法确定时选择 out_of_scope 和 unrelated。`,
      prompt: JSON.stringify({ input, activeOperation, recentContext, summary }),
    })
    const output = result.output
    if (!activeOperation && (output.relation === "continue" || output.relation === "modify")) {
      return { scope: output.scope, relation: "unrelated" as const }
    }
    return output
  } catch {
    return fallbackScope(input, activeOperation)
  }
}
