import type { Metadata } from "next"
import type { LucideIcon } from "lucide-react"
import {
  AppWindowIcon,
  ArchiveIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  BadgeCheckIcon,
  BookOpenTextIcon,
  BotIcon,
  CalendarClockIcon,
  ContactRoundIcon,
  FeatherIcon,
  HeartIcon,
  ListChecksIcon,
  NotebookPenIcon,
  PenLineIcon,
  ReceiptTextIcon,
  Settings2Icon,
  ShapesIcon,
  ShieldCheckIcon,
  StickyNoteIcon,
  TargetIcon,
  WalletCardsIcon,
} from "lucide-react"
import Link from "next/link"

import { RecordIcon } from "@/components/landing/record-icon"
import Logo from "@/components/logo"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { SITE_KEYWORDS, SUB_APPS, type SubAppDefinition } from "@/lib/seo-content"
import { SITE_LOCALE, SITE_NAME, getSiteUrl } from "@/lib/site-config"
import { cn } from "@/lib/utils"

const pageTitle = "小记 Agent 与可插拔生活子 App"
const pageDescription =
  "了解记了么的小记 Agent、可插拔生活子 App、AI 对话与手动操作。按需开启记账、日记、心情、日程、待办、打卡、目标、记录、档案、资产、人际与备忘。"

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  keywords: SITE_KEYWORDS,
  alternates: {
    canonical: getSiteUrl("/features"),
  },
  openGraph: {
    type: "website",
    locale: SITE_LOCALE,
    url: getSiteUrl("/features"),
    siteName: SITE_NAME,
    title: `${pageTitle}｜${SITE_NAME}`,
    description: pageDescription,
    images: [
      {
        url: getSiteUrl("/opengraph-image"),
        width: 1200,
        height: 630,
        alt: "记了么小记 Agent 与可插拔生活子 App",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${pageTitle}｜${SITE_NAME}`,
    description: pageDescription,
    images: [getSiteUrl("/opengraph-image")],
  },
}

type FeatureItem = {
  description: string
  icon: LucideIcon
  name: string
}

const subAppIcons: Record<SubAppDefinition["id"], LucideIcon> = {
  accounting: ReceiptTextIcon,
  archives: ArchiveIcon,
  assets: WalletCardsIcon,
  diary: BookOpenTextIcon,
  essay: FeatherIcon,
  goals: TargetIcon,
  habit: BadgeCheckIcon,
  memo: StickyNoteIcon,
  mood: HeartIcon,
  notes: NotebookPenIcon,
  records: ShapesIcon,
  relationships: ContactRoundIcon,
  schedule: CalendarClockIcon,
  todo: ListChecksIcon,
}

const productModel: FeatureItem[] = [
  {
    name: "一个小记 Agent",
    description: "用自然语言表达需求，小记帮助判断应该使用哪个已经开启的子 App。",
    icon: BotIcon,
  },
  {
    name: "多个平级子 App",
    description: "记账、日记、记录、档案和资产各有清楚边界，不把所有事情混成一种数据。",
    icon: AppWindowIcon,
  },
  {
    name: "按需打开或关闭",
    description: "在我的设置中组合需要的功能，让工作台和 Agent 保持简单。",
    icon: Settings2Icon,
  },
]

const agentFeatures: FeatureItem[] = [
  {
    name: "自然语言操作",
    description: "从一句自然的话开始记录、查询或更新，不需要先记住复杂命令。",
    icon: BotIcon,
  },
  {
    name: "手动操作始终可用",
    description: "进入对应子 App 查看列表、设置和详情，精确创建或修改每一项内容。",
    icon: PenLineIcon,
  },
  {
    name: "只连接已开启功能",
    description: "小记只读取和操作你已经打开的子 App，关闭的功能不进入可用范围。",
    icon: ShieldCheckIcon,
  },
]

const flexibleExamples = [
  {
    name: "记录",
    description:
      "列表中可以添加睡眠、健身、喝水、体重、身体状态和用药记录。每张卡片都有自己的详情。",
    examples: ["睡眠记录", "健身记录", "喝水记录", "用药记录"],
    icon: ShapesIcon,
  },
  {
    name: "档案",
    description:
      "为小猫、小狗、小兔子、植物或其他重要事物建立档案，并持续维护它们的资料。",
    examples: ["小猫档案", "小狗档案", "植物档案", "成长档案"],
    icon: ArchiveIcon,
  },
  {
    name: "资产",
    description:
      "把房产、车辆、数码设备、收藏品和其他个人资产整理成清晰的卡片与详情。",
    examples: ["房产", "车辆", "数码设备", "收藏品"],
    icon: WalletCardsIcon,
  },
  {
    name: "人际",
    description: "保存家人、朋友、同事和客户的信息，也记住重要日期与相处片段。",
    examples: ["家人", "朋友", "同事", "客户"],
    icon: ContactRoundIcon,
  },
]

export default function FeaturesPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute -top-56 left-1/3 size-[32rem] rounded-full bg-primary/5 blur-3xl" />

      <div className="relative mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between gap-6 py-6">
          <Logo href="/" />
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            <ArrowLeftIcon data-icon="inline-start" />
            返回首页
          </Link>
        </header>

        <section className="grid items-end gap-8 py-14 lg:grid-cols-[1fr_0.55fr] lg:py-24">
          <div className="flex max-w-4xl flex-col items-start gap-6">
            <Badge variant="outline">小记 Agent · 可插拔生活子 App</Badge>
            <h1 className="text-5xl leading-[1.08] font-semibold tracking-[-0.045em] text-balance sm:text-6xl lg:text-7xl">
              需要什么，就打开什么。
            </h1>
            <p className="max-w-2xl text-base leading-7 text-foreground/70 sm:text-lg sm:leading-8">
              每个人想记录的生活都不一样。选择需要的子 App，用小记 Agent 或手动操作，
              让自己的生活工具始终简单、清楚、可控。
            </p>
          </div>

          <Card variant="primary" className="[--card-spacing:--spacing(5)]">
            <CardHeader>
              <Badge variant="secondary">我的设置</Badge>
              <CardTitle className="mt-3 text-xl" role="heading" aria-level={2}>
                打开“记录”，关闭“资产”
              </CardTitle>
              <CardDescription className="mt-2 leading-6">
                工作台只保留需要的功能，小记也只连接已经打开的子 App。
              </CardDescription>
            </CardHeader>
          </Card>
        </section>

        <Separator />

        <section aria-labelledby="product-model-title" className="flex flex-col gap-10 py-16">
          <div className="grid items-start gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-8">
            <h2
              id="product-model-title"
              className="w-fit rounded-lg bg-primary/10 px-3 py-2 text-2xl leading-tight font-semibold tracking-tight ring-1 ring-primary/15 sm:text-3xl"
            >
              你的生活组合
            </h2>
            <p className="max-w-xl text-sm leading-6 text-foreground/65 sm:pt-1">
              记了么只有一个小记 Agent，下面连接多个平级子 App。子 App 内的列表、设置、
              卡片和详情，都服务于各自清楚的生活场景。
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {productModel.map((feature, index) => (
              <Card
                key={feature.name}
                variant={index === 0 ? "secondary" : "outline"}
                className="min-h-60"
              >
                <CardHeader>
                  <RecordIcon
                    icon={feature.icon}
                    size="md"
                    tone={index === 0 ? "inverse" : "brand"}
                  />
                  <CardTitle className="mt-5 text-xl" role="heading" aria-level={3}>
                    {feature.name}
                  </CardTitle>
                  <CardDescription className="mt-2 leading-6">
                    {feature.description}
                  </CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        <section aria-labelledby="agent-features-title" className="flex flex-col gap-10 py-16">
          <div className="grid items-start gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-8">
            <h2
              id="agent-features-title"
              className="w-fit rounded-lg bg-primary/10 px-3 py-2 text-2xl leading-tight font-semibold tracking-tight ring-1 ring-primary/15 sm:text-3xl"
            >
              小记 Agent
            </h2>
            <p className="max-w-xl text-sm leading-6 text-foreground/65 sm:pt-1">
              小记是所有已开启子 App 的智能入口，但不是唯一入口。AI 帮你更快记录，
              手动页面让每一次操作保持精确。
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {agentFeatures.map((feature, index) => (
              <Card
                key={feature.name}
                variant={index === 2 ? "primary" : "outline"}
                className="min-h-60"
              >
                <CardHeader>
                  <RecordIcon
                    icon={feature.icon}
                    size="md"
                    tone={index === 2 ? "on-brand" : "brand"}
                  />
                  <CardTitle className="mt-5 text-xl" role="heading" aria-level={3}>
                    {feature.name}
                  </CardTitle>
                  <CardDescription className="mt-2 leading-6">
                    {feature.description}
                  </CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        <section aria-labelledby="sub-apps-title" className="flex flex-col gap-10 py-16">
          <div className="grid items-start gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-8">
            <h2
              id="sub-apps-title"
              className="w-fit rounded-lg bg-primary/10 px-3 py-2 text-2xl leading-tight font-semibold tracking-tight ring-1 ring-primary/15 sm:text-3xl"
            >
              生活子 App
            </h2>
            <p className="max-w-xl text-sm leading-6 text-foreground/65 sm:pt-1">
              记账、日记、心情、日程、待办、打卡、目标、记录、档案、资产、人际、备忘、
              笔记和随笔都是平级功能。
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {SUB_APPS.map((subApp) => {
              const Icon = subAppIcons[subApp.id]

              return (
                <Card key={subApp.id} variant="outline" className="min-h-64">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-4">
                      <RecordIcon icon={Icon} size="md" tone="brand" />
                      <Badge variant={subApp.status === "已经支持" ? "default" : "outline"}>
                        {subApp.status}
                      </Badge>
                    </div>
                    <CardTitle className="mt-5 text-xl" role="heading" aria-level={3}>
                      {subApp.name}
                    </CardTitle>
                    <CardDescription className="mt-2 leading-6">
                      {subApp.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="mt-auto flex flex-wrap gap-2">
                    {subApp.examples.map((example) => (
                      <Badge key={example} variant="outline">
                        {example}
                      </Badge>
                    ))}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </section>

        <section aria-labelledby="flexible-content-title" className="flex flex-col gap-10 py-16">
          <div className="grid items-start gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-8">
            <h2
              id="flexible-content-title"
              className="w-fit rounded-lg bg-primary/10 px-3 py-2 text-2xl leading-tight font-semibold tracking-tight ring-1 ring-primary/15 sm:text-3xl"
            >
              内容由你添加
            </h2>
            <p className="max-w-xl text-sm leading-6 text-foreground/65 sm:pt-1">
              睡眠记录和小猫档案不是新的子 App，而是你在对应子 App 列表中添加的卡片。
              每张卡片都可以进入自己的详情。
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {flexibleExamples.map((feature, index) => (
              <Card key={feature.name} variant={index === 0 ? "secondary" : "outline"}>
                <CardHeader>
                  <RecordIcon
                    icon={feature.icon}
                    size="md"
                    tone={index === 0 ? "inverse" : "brand"}
                  />
                  <CardTitle className="mt-5 text-xl" role="heading" aria-level={3}>
                    {feature.name}列表
                  </CardTitle>
                  <CardDescription className="mt-2 leading-6">
                    {feature.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {feature.examples.map((example) => (
                    <Badge key={example} variant={index === 0 ? "secondary" : "outline"}>
                      {example}
                    </Badge>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="py-16 sm:py-20">
          <Card variant="soft" className="items-start">
            <CardHeader>
              <CardTitle className="text-2xl sm:text-3xl" role="heading" aria-level={2}>
                从需要的那一个子 App 开始。
              </CardTitle>
              <CardDescription className="max-w-xl leading-6">
                不必一次管理所有事情。打开此刻需要的功能，让小记陪你慢慢建立自己的生活系统。
              </CardDescription>
              <Link href="/login" className={cn(buttonVariants({ size: "lg" }), "mt-3 w-fit")}>
                开始使用记了么
                <ArrowRightIcon data-icon="inline-end" />
              </Link>
            </CardHeader>
          </Card>
        </section>

        <Separator />
        <footer className="flex flex-col gap-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <Logo href="/" />
          <p>需要什么，就打开什么。</p>
        </footer>
      </div>
    </main>
  )
}
