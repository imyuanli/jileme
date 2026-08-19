import { cookies } from "next/headers"

import { badRequest, fail, ok, tooManyRequests } from "@/lib/response"
import { createClient } from "@/lib/supabase/server"
import type { SendEmailOtpRequest, SendEmailOtpResponse } from "@/types/user"

const RESEND_AFTER_SECONDS = 60
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type SendEmailOtpPayload = Partial<Record<keyof SendEmailOtpRequest, unknown>>

async function readPayload(request: Request): Promise<SendEmailOtpPayload | null> {
  try {
    return (await request.json()) as SendEmailOtpPayload
  } catch {
    return null
  }
}

export async function POST(request: Request) {
  try {
    const payload = await readPayload(request)
    const email = typeof payload?.email === "string" ? payload.email.trim() : ""

    if (!EMAIL_PATTERN.test(email)) {
      return badRequest("请输入有效的邮箱地址", "AUTH_INVALID_EMAIL")
    }

    const cookieStore = await cookies()
    const supabase = createClient(cookieStore)
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
      },
    })

    if (error) {
      if (error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit") {
        return tooManyRequests("发送太频繁，请稍后再试", "AUTH_OTP_RATE_LIMITED")
      }

      if (error.code === "email_address_invalid" || error.code === "email_address_not_authorized") {
        return badRequest("请输入有效的邮箱地址", "AUTH_INVALID_EMAIL")
      }

      if (
        error.code === "otp_disabled" ||
        error.code === "email_provider_disabled" ||
        error.code === "signup_disabled"
      ) {
        return fail(undefined, "邮箱验证码暂时不可用，请稍后再试", "AUTH_OTP_UNAVAILABLE")
      }

      return fail(undefined, "验证码发送失败，请稍后再试", "AUTH_OTP_UNAVAILABLE")
    }

    return ok({ email, resendAfterSeconds: RESEND_AFTER_SECONDS } satisfies SendEmailOtpResponse)
  } catch {
    return fail(undefined, "验证码发送失败，请稍后再试", "AUTH_OTP_UNAVAILABLE")
  }
}
