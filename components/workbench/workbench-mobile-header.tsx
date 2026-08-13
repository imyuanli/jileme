import Link from "next/link"
import { ChevronLeft } from "lucide-react"

import { Button } from "@/components/ui/button"

export function WorkbenchMobileHeader({ isAccounting }: { isAccounting: boolean }) {
  if (!isAccounting) return null

  return (
    <header className="relative flex h-12 shrink-0 items-center border-b border-border bg-background px-3 lg:hidden">
      <Button
        variant="ghost"
        size="icon-sm"
        render={<Link href="/home" />}
        aria-label="返回首页"
        title="返回首页"
      >
        <ChevronLeft />
      </Button>
      <h1 className="pointer-events-none absolute inset-x-12 text-center text-sm font-semibold">
        记账
      </h1>
    </header>
  )
}
