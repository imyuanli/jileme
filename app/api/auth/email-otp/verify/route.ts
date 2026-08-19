import { cookies } from "next/headers"

import { badRequest, fail, ok } from "@/lib/response"
import { createClient } from "@/lib/supabase/server"
import type { VerifyEmailOtpRequest, VerifyEmailOtpResponse } from "@/types/user"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const OTP_PATTERN = /^\d{6}$/

type VerifyEmailOtpPayload = Partial<Record<keyof VerifyEmailOtpRequest, unknown>>

async function readPayload(request: Request): Promise<VerifyEmailOtpPayload | null> {
  try {
    return (await request.json()) as VerifyEmailOtpPayload
  } catch {
    return null
  }
}

export async function POST(request: Request) {
  try {
    const payload = await readPayload(request)
    const email = typeof payload?.email === "string" ? payload.email.trim() : ""
    const token = typeof payload?.token === "string" ? payload.token.trim() : ""

    if (!EMAIL_PATTERN.test(email)) {
      return badRequest("请输入有效的邮箱地址", "AUTH_INVALID_EMAIL")
    }

    if (!OTP_PATTERN.test(token)) {
      return badRequest("请输入 6 位数字验证码", "AUTH_INVALID_OTP")
    }

    const cookieStore = await cookies()
    const supabase = createClient(cookieStore)
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: "email",
    })

    if (error) {
      if (error.code === "otp_expired" || error.code === "invalid_credentials") {
        return badRequest("验证码不正确或已过期，请重新输入", "AUTH_INVALID_OTP")
      }

      return fail(undefined, "登录失败，请稍后再试", "AUTH_LOGIN_FAILED")
    }

    return ok({ email: data.user?.email ?? email } satisfies VerifyEmailOtpResponse)
  } catch {
    return fail(undefined, "登录失败，请稍后再试", "AUTH_LOGIN_FAILED")
  }
}
