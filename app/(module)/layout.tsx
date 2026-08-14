import type { ReactNode } from "react"

import { WorkbenchShell } from "@/components/workbench/workbench-shell"
import { requireCurrentUser } from "@/lib/server/auth"

export default async function ModuleLayout({ children }: { children: ReactNode }) {
  await requireCurrentUser()

  return <WorkbenchShell contentMode="module">{children}</WorkbenchShell>
}
