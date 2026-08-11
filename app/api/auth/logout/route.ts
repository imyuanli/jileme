import { cookies } from "next/headers"

import { fail, ok } from "@/lib/response"
import { createClient } from "@/lib/supabase/server"

export async function POST() {
  try {
    const cookieStore = await cookies()
    const supabase = createClient(cookieStore)

    await supabase.auth.signOut()

    return ok(null)
  } catch (error) {
    return fail(error)
  }
}
