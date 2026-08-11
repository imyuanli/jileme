import type { ReactNode } from "react"

import { requireCurrentUser } from "@/lib/server/auth"

export default async function ModuleLayout({ children }: { children: ReactNode }) {
  await requireCurrentUser()

  return <div className="min-h-dvh bg-background text-foreground">{children}</div>
}
