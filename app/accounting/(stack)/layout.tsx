import type { ReactNode } from "react"

export default function AccountingStackLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-0 w-full flex-1 overflow-y-auto">{children}</div>
}
