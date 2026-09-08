import { ArrowRightIcon } from "lucide-react"
import Link from "next/link"

import { AiRecording } from "@/components/landing/ai-recording"
import { LandingHero } from "@/components/landing/landing-hero"
import { LifeRecordStream } from "@/components/landing/life-record-stream"
import { ProductFaq } from "@/components/landing/product-faq"
import { RecordCapabilities } from "@/components/landing/record-capabilities"
import { RecordJourney } from "@/components/landing/record-journey"
import { RecordOrbit } from "@/components/landing/record-orbit"
import Logo from "@/components/logo"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"

const navigation = [
  { href: "#xiaoji-ai", label: "小记 Agent" },
  { href: "#sub-apps", label: "生活子 App" },
  { href: "#journey", label: "按需启用" },
  { href: "/features", label: "全部功能" },
]

export function LandingPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute -top-48 right-[-10rem] size-[28rem] rounded-full bg-primary/5 blur-3xl" />

      <div className="relative mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between gap-6 py-6">
          <Logo href="/" />
          <nav aria-label="首页导航" className="hidden items-center gap-7 text-sm lg:flex">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <Link href="/login" className={buttonVariants({ variant: "outline" })}>
            开始记录
          </Link>
        </header>

        <LandingHero />
        <AiRecording />
        <RecordCapabilities />
        <RecordJourney />
        <LifeRecordStream />
        <ProductFaq />

        <section aria-labelledby="closing-title" className="py-16 sm:py-20">
          <Card variant="soft" className="grid items-center lg:grid-cols-[1fr_0.75fr]">
            <div>
              <CardHeader>
                <CardTitle id="closing-title" role="heading" aria-level={2}>
                  以后回头看，今天也在。
                </CardTitle>
                <CardDescription className="max-w-xl">
                  从第一条记录开始，让零散的日子慢慢连成自己的生活。
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/login" className={buttonVariants({ size: "lg" })}>
                  进入记了么
                  <ArrowRightIcon data-icon="inline-end" />
                </Link>
              </CardContent>
            </div>
            <RecordOrbit className="min-h-64 rounded-none bg-transparent ring-0 lg:min-h-72" />
          </Card>
        </section>

        <Separator />
        <footer className="flex flex-col gap-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <Logo href="/" />
          <div className="flex flex-col gap-3 sm:items-end">
            <Link href="/features" className="text-foreground underline-offset-4 hover:underline">
              查看小记 Agent 与全部生活子 App
            </Link>
            <p>需要什么，就打开什么。</p>
          </div>
        </footer>
      </div>
    </main>
  )
}
