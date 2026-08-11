import { ok, unauthorized } from "@/lib/response"
import { getCurrentUser } from "@/lib/server/auth"

export async function GET() {
  const user = await getCurrentUser()

  if (!user) {
    return unauthorized()
  }

  return ok(user)
}
