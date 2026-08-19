import { cookies } from "next/headers"

import { badRequest, fail, ok } from "@/lib/response"
import { createClient } from "@/lib/supabase/server"
import type { LoginRequest, LoginResponse } from "@/types/user"

type LoginPayload = Partial<Record<keyof LoginRequest, unknown>>

async function readPayload(request: Request): Promise<LoginPayload | null> {
  try {
    return (await request.json()) as LoginPayload
  } catch {
    return null
  }
}

export async function POST(request: Request) {
  try {
    const payload = await readPayload(request)
    const email = typeof payload?.email === "string" ? payload.email.trim() : ""
    const password = typeof payload?.password === "string" ? payload.password : ""

    if (!email || !password) {
      return badRequest("请输入邮箱和密码")
    }

    const cookieStore = await cookies()
    const supabase = createClient(cookieStore)
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      return badRequest("邮箱或密码不正确，请检查后再试")
    }

    return ok({ email: data.user?.email ?? email } satisfies LoginResponse)
  } catch {
    return fail(undefined, "登录失败，请稍后再试", "AUTH_LOGIN_FAILED")
  }
}
