import { cookies } from "next/headers"

import { fail, ok, unauthorized } from "@/lib/response"
import { removeAccountingBudget } from "@/lib/server/accounting"
import { getCurrentUser } from "@/lib/server/auth"
import { createClient } from "@/lib/supabase/server"
import type { DeleteAccountingBudgetResponse } from "@/types/accounting"

export async function POST() {
  try {
    const user = await getCurrentUser()
    if (!user) return unauthorized()

    await removeAccountingBudget(createClient(await cookies()), user.id)
    return ok({ deleted: true } satisfies DeleteAccountingBudgetResponse, "预算已关闭")
  } catch (error) {
    return fail(error)
  }
}
