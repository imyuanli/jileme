import { NextResponse } from "next/server"

import type { ApiCode, ApiResponse } from "@/types/api"

const DEFAULT_ERROR_MESSAGE = "服务器错误"

function json<T>(status: number, code: ApiCode, message: string, data: T | null = null) {
  return NextResponse.json<ApiResponse<T>>(
    {
      code,
      message,
      data,
    },
    { status }
  )
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) {
    return error.message
  }

  if (typeof error === "string" && error) {
    return error
  }

  return fallback
}

export const ok = <T = null>(data: T | null = null, message = "成功") => {
  return json(200, 200, message, data)
}

export const created = <T = null>(data: T | null = null, message = "创建成功") => {
  return json(201, 201, message, data)
}

export const badRequest = (message = "请求参数错误", code: ApiCode = 400) => {
  return json(400, code, message)
}

export const unauthorized = (message = "未登录", code: ApiCode = 401) => {
  return json(401, code, message)
}

export const forbidden = (message = "无权限", code: ApiCode = 403) => {
  return json(403, code, message)
}

export const notFound = (message = "资源不存在", code: ApiCode = 404) => {
  return json(404, code, message)
}

export const tooManyRequests = (message = "请求过于频繁", code: ApiCode = 429) => {
  return json(429, code, message)
}

export const fail = (error?: unknown, message = DEFAULT_ERROR_MESSAGE, code: ApiCode = 500) => {
  return json(500, code, getErrorMessage(error, message))
}
