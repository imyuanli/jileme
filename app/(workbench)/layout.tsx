import type { ReactNode } from "react"

import { WorkbenchShell } from "@/components/workbench/workbench-shell"
import { requireCurrentUser } from "@/lib/server/auth"

export default async function WorkbenchLayout({ children }: { children: ReactNode }) {
  const user = await requireCurrentUser()

  return <WorkbenchShell email={user.email}>{children}</WorkbenchShell>
}
