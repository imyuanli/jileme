import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import type { SupabaseClient } from "@supabase/supabase-js"

import { createClient } from "@/lib/supabase/server"
import type { CurrentUser } from "@/types/user"

function getEmail(claims: Record<string, unknown>) {
  return typeof claims.email === "string" ? claims.email : "已登录用户"
}

export async function getCurrentUser(client?: SupabaseClient): Promise<CurrentUser | null> {
  const supabase = client ?? createClient(await cookies())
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
