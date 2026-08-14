import type { ReactNode } from "react"

import { WorkbenchShell } from "@/components/workbench/workbench-shell"
import { requireCurrentUser } from "@/lib/server/auth"

export default async function WorkbenchLayout({ children }: { children: ReactNode }) {
  await requireCurrentUser()

  return <WorkbenchShell contentMode="workbench">{children}</WorkbenchShell>
}
