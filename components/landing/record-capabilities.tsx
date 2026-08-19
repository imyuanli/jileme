import type { LucideIcon } from "lucide-react"
import {
  BadgeCheckIcon,
  CalendarClockIcon,
  NotebookPenIcon,
  ReceiptTextIcon,
  StickyNoteIcon,
  TargetIcon,
} from "lucide-react"

import { LandingSectionHeading } from "@/components/landing/landing-section-heading"
import { RecordIcon } from "@/components/landing/record-icon"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

type RecordCapability = {
  description: string
  icon: LucideIcon
  name: string
  number: string
  variant: "outline" | "primary" | "secondary" | "soft"
}

const capabilities: RecordCapability[] = [
  {
    number: "01",
    name: "记账",
    description: "看见每天的钱花在了哪里。",
    icon: ReceiptTextIcon,
    variant: "outline",
  },
  {
    number: "02",
    name: "日记",
    description: "留下今天发生的事与当时的心情。",
    icon: NotebookPenIcon,
    variant: "primary",
  },
  {
    number: "03",
    name: "目标",
    description: "把想去的地方拆成一步一步。",
    icon: TargetIcon,
    variant: "soft",
  },
  {
    number: "04",
    name: "打卡",
    description: "让每一次坚持都留下痕迹。",
    icon: BadgeCheckIcon,
    variant: "outline",
  },
  {
    number: "05",
    name: "日程",
    description: "不错过那些值得记住的时刻。",
    icon: CalendarClockIcon,
    variant: "soft",
  },
  {
    number: "06",
    name: "笔记",
    description: "先接住一闪而过的念头。",
    icon: StickyNoteIcon,
    variant: "secondary",
  },
]

export function RecordCapabilities() {
  return (
    <section
      id="records"
      aria-labelledby="records-title"
      className="flex scroll-mt-8 flex-col gap-10 py-16"
    >
      <LandingSectionHeading
        id="records-title"
        title="记录方式"
        description="生活不只一种记录方式。重要的不是把它变成数据，而是在需要回头时，仍能找到当时的自己。"
      />

      <div className="grid gap-6 md:grid-cols-2">
        {capabilities.map((capability) => {
          const Icon = capability.icon
          const iconTone =
            capability.variant === "primary"
              ? "on-brand"
              : capability.variant === "secondary"
                ? "inverse"
                : "brand"

          return (
            <Card key={capability.name} variant={capability.variant} className="min-h-56">
              <CardHeader>
                <div className="font-mono text-xs tracking-wider opacity-55">
                  {capability.number}
                </div>
                <CardTitle className="mt-2" role="heading" aria-level={3}>
                  <Badge variant={capability.variant === "primary" ? "secondary" : "default"}>
                    {capability.name}
                  </Badge>
                </CardTitle>
                <CardDescription className="mt-2 max-w-sm">
                  {capability.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="mt-auto items-end">
                <RecordIcon icon={Icon} size="lg" tone={iconTone} />
              </CardContent>
            </Card>
          )
        })}
      </div>
    </section>
  )
}
