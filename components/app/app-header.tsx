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
    <header className="sticky top-0 z-20 shrink-0 border-b border-border bg-background/95 backdrop-blur-xl">
      <div className="grid min-h-14 w-full grid-cols-[minmax(2.75rem,1fr)_minmax(0,auto)_minmax(2.75rem,1fr)] items-center gap-2 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 justify-start">
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            className="size-11"
            onClick={() => router.back()}
            aria-label={backLabel}
            title={backLabel}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
        </div>
        <h1 className="max-w-[min(52vw,30rem)] truncate text-center text-base font-semibold tracking-tight lg:text-lg">
          {title}
        </h1>
        <div className="flex min-w-0 justify-end">{action}</div>
      </div>
    </header>
  )
}
