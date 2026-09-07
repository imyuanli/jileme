import { createOpenAI } from "@ai-sdk/openai"
import type { LanguageModel } from "ai"

type AgentModelKind = "main" | "router" | "summary"

const MODEL_ENV: Record<AgentModelKind, string> = {
  main: "AI_MAIN_MODEL",
  router: "AI_ROUTER_MODEL",
  summary: "AI_SUMMARY_MODEL",
}

function requireServerEnv(name: string) {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`缺少服务端环境变量 ${name}`)
  return value
}

function requireServerEnvWithFallback(name: string, fallbackName: string) {
  const value = process.env[name]?.trim() || process.env[fallbackName]?.trim()
  if (!value) throw new Error(`缺少服务端环境变量 ${name}`)
  return value
}

function getThinkingOverride() {
  const value = process.env.AI_ENABLE_THINKING?.trim().toLowerCase()
  if (!value) return undefined
  if (value === "true") return true
  if (value === "false") return false
  throw new Error("AI_ENABLE_THINKING 必须是 true 或 false")
}

function createProviderFetch(enableThinking: boolean | undefined): typeof fetch | undefined {
  if (enableThinking === undefined) return undefined

  return async (input, init) => {
    if (typeof init?.body !== "string") return fetch(input, init)

    try {
      const body = JSON.parse(init.body) as unknown
      if (typeof body !== "object" || body === null || Array.isArray(body)) {
        return fetch(input, init)
      }
      return fetch(input, {
        ...init,
        body: JSON.stringify({ ...body, enable_thinking: enableThinking }),
      })
    } catch {
      return fetch(input, init)
    }
  }
}

export function assertAgentEnabled() {
  if (process.env.AGENT_ENABLED !== "true") {
    throw new Error("小记暂时不可用")
  }
}

export function getAgentModelId(kind: AgentModelKind) {
  const modelId = process.env[MODEL_ENV[kind]]?.trim() || requireServerEnv("AI_MODEL")
  if (!/^[a-z0-9][a-z0-9._-]{0,127}$/i.test(modelId)) {
    throw new Error(`${MODEL_ENV[kind]} 不是有效的模型标识`)
  }
  return modelId
}

export function getAgentModel(kind: AgentModelKind): LanguageModel {
  const apiKey = requireServerEnvWithFallback("AI_API_KEY", "DASHSCOPE_API_KEY")
  const baseURL = requireServerEnvWithFallback("AI_BASE_URL", "DASHSCOPE_BASE_URL").replace(
    /\/+$/,
    ""
  )

  try {
    const url = new URL(baseURL)
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error()
  } catch {
    throw new Error("AI_BASE_URL 不是有效的 HTTP URL")
  }

  return createOpenAI({
    apiKey,
    baseURL,
    fetch: createProviderFetch(getThinkingOverride()),
  }).chat(getAgentModelId(kind))
}

export function getToolApprovalSecret() {
  const secret = requireServerEnv("TOOL_APPROVAL_SECRET")
  if (secret.length < 32) throw new Error("TOOL_APPROVAL_SECRET 至少需要 32 个字符")
  return secret
}
