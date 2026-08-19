import { ArrowRightIcon } from "lucide-react"
import Link from "next/link"

import { RecordOrbit } from "@/components/landing/record-orbit"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function LandingHero() {
  return (
    <section
      aria-labelledby="landing-title"
      className="grid items-center gap-10 py-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:py-20"
    >
      <div className="flex flex-col items-start gap-6 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-700">
        <Badge variant="outline">All in one 生活记录平台</Badge>
        <div className="flex flex-col gap-5">
          <h1
            id="landing-title"
            className="max-w-2xl text-5xl leading-[1.12] font-semibold tracking-[-0.04em] text-balance sm:text-6xl lg:text-7xl"
          >
            把生活，一件件记下来。
          </h1>
          <p className="max-w-xl text-base leading-7 text-foreground/70 sm:text-lg sm:leading-8">
            账目、日记、目标、打卡、日程和笔记，都在一个地方，慢慢连成你的生活。
          </p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}>
            开始记录
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
          <Link
            href="#records"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full sm:w-auto")}
          >
            看看能记什么
          </Link>
        </div>
      </div>

      <RecordOrbit />
    </section>
  )
}
