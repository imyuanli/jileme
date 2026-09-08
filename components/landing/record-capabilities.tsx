import type { LucideIcon } from "lucide-react"
import {
  ArchiveIcon,
  BadgeCheckIcon,
  CalendarClockIcon,
  ContactRoundIcon,
  FeatherIcon,
  HeartIcon,
  ListChecksIcon,
  NotebookPenIcon,
  ReceiptTextIcon,
  ScrollTextIcon,
  ShapesIcon,
  StickyNoteIcon,
  TargetIcon,
  WalletCardsIcon,
} from "lucide-react"

import { LandingSectionHeading } from "@/components/landing/landing-section-heading"
import { RecordIcon } from "@/components/landing/record-icon"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { SUB_APPS, type SubAppDefinition } from "@/lib/seo-content"

const icons: Record<SubAppDefinition["id"], LucideIcon> = {
  accounting: ReceiptTextIcon,
  archives: ArchiveIcon,
  assets: WalletCardsIcon,
  diary: NotebookPenIcon,
  essay: FeatherIcon,
  goals: TargetIcon,
  habit: BadgeCheckIcon,
  memo: StickyNoteIcon,
  mood: HeartIcon,
  notes: ScrollTextIcon,
  records: ShapesIcon,
  relationships: ContactRoundIcon,
  schedule: CalendarClockIcon,
  todo: ListChecksIcon,
}

export function RecordCapabilities() {
  return (
    <section
      id="sub-apps"
      aria-labelledby="sub-apps-title"
      className="flex scroll-mt-8 flex-col gap-10 py-16"
    >
      <LandingSectionHeading
        id="sub-apps-title"
        title="生活子 App"
        description="每个子 App 都有清楚的用途，又可以按需开启或关闭。只留下你真正需要的生活功能。"
      />

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {SUB_APPS.map((subApp, index) => {
          const Icon = icons[subApp.id]
          const variant = index === 0 ? "primary" : index === 7 ? "secondary" : "outline"
          const iconTone = variant === "primary" ? "on-brand" : variant === "secondary" ? "inverse" : "brand"

          return (
            <Card key={subApp.id} variant={variant} className="min-h-64">
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <RecordIcon icon={Icon} size="md" tone={iconTone} />
                  <Badge variant={variant === "primary" ? "secondary" : "outline"}>
                    {subApp.status}
                  </Badge>
                </div>
                <CardTitle className="mt-4 text-xl" role="heading" aria-level={3}>
                  {subApp.name}
                </CardTitle>
                <CardDescription className="mt-2 max-w-sm">{subApp.description}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto flex flex-wrap gap-2">
                {subApp.examples.map((example) => (
                  <Badge key={example} variant={variant === "secondary" ? "secondary" : "outline"}>
                    {example}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </section>
  )
}
