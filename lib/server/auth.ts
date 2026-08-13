import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import type { CurrentUser } from "@/lib/api/user"
import { createClient } from "@/lib/supabase/server"

function getEmail(claims: Record<string, unknown>) {
  return typeof claims.email === "string" ? claims.email : "已登录用户"
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const { data, error } = await supabase.auth.getClaims()
  const claims = data?.claims
  const userId = claims?.sub

  if (error || typeof userId !== "string") {
    return null
  }

  return {
    id: userId,
    email: getEmail(claims ?? {}),
  }
}

export async function requireCurrentUser() {
  const user = await getCurrentUser()

  if (!user) {
    redirect("/login")
  }

  return user
}
