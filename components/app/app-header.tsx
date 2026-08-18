"use client"

import type { ReactNode } from "react"
import { ChevronLeft } from "lucide-react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"

type AppHeaderProps = {
  title: string
  backLabel?: string
  action?: ReactNode
}

export function AppHeader({ title, backLabel = "返回", action }: AppHeaderProps) {
  const router = useRouter()

  return (
    <header className="sticky top-0 z-20 shrink-0 border-b border-border bg-background/95 backdrop-blur-xl lg:hidden">
      <div className="grid h-14 w-full grid-cols-[1fr_auto_1fr] items-center gap-2 px-4">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="justify-self-start"
          onClick={() => router.back()}
          aria-label={backLabel}
          title={backLabel}
        >
          <ChevronLeft aria-hidden="true" />
        </Button>
        <div className="max-w-[min(60vw,24rem)] truncate text-center text-base font-semibold tracking-tight">
          {title}
        </div>
        <div className="flex min-w-0 justify-self-end">{action}</div>
      </div>
    </header>
  )
}
