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
        <Badge variant="outline">小记 Agent · 可插拔生活子 App</Badge>
        <div className="flex flex-col gap-5">
          <h1
            id="landing-title"
            className="max-w-2xl text-5xl leading-[1.12] font-semibold tracking-[-0.04em] text-balance sm:text-6xl lg:text-7xl"
          >
            一个小记，连接你真正需要的生活。
          </h1>
          <p className="max-w-xl text-base leading-7 text-foreground/70 sm:text-lg sm:leading-8">
            记账、日记、心情、日程、待办、打卡、目标、记录、档案、资产、人际与备忘，
            按需打开。你可以告诉小记，也可以自己动手记录。
          </p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}>
            开始记录
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
          <Link
            href="#xiaoji-ai"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full sm:w-auto")}
          >
            认识小记 Agent
          </Link>
        </div>
      </div>

      <RecordOrbit />
    </section>
  )
}
