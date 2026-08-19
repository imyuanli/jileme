import {
  BadgeCheckIcon,
  CalendarClockIcon,
  NotebookPenIcon,
  ReceiptTextIcon,
  TargetIcon,
} from "lucide-react"

import { LandingSectionHeading } from "@/components/landing/landing-section-heading"
import { RecordIcon } from "@/components/landing/record-icon"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const moments = [
  {
    period: "上午",
    records: [
      { label: "早餐", detail: "支出 ¥18", icon: ReceiptTextIcon },
      { label: "今日目标", detail: "完成首页线框稿", icon: TargetIcon },
    ],
  },
  {
    period: "下午",
    records: [
      { label: "随手记", detail: "风里开始有一点秋天的味道。", icon: NotebookPenIcon },
      { label: "日程", detail: "18:30 去公园散步", icon: CalendarClockIcon },
    ],
  },
  {
    period: "晚上",
    records: [
      { label: "打卡", detail: "跑步 3 公里", icon: BadgeCheckIcon },
      { label: "日记", detail: "今天做成了一件惦记很久的事。", icon: NotebookPenIcon },
    ],
  },
]

export function LifeRecordStream() {
  return (
    <section
      id="timeline"
      aria-labelledby="timeline-title"
      className="flex scroll-mt-8 flex-col gap-10 py-16"
    >
      <LandingSectionHeading
        id="timeline-title"
        title="生活轨迹"
        description="一天会留下很多种痕迹。它们不必整齐，却可以在同一个地方被好好保存。"
      />

      <Card variant="secondary" className="[--card-spacing:--spacing(5)]">
        <CardHeader>
          <Badge>场景示意</Badge>
          <CardTitle className="mt-3" role="heading" aria-level={3}>
            一天，会留下很多种痕迹。
          </CardTitle>
          <CardDescription className="max-w-2xl">
            从早上的一笔花费，到夜里的几句话，记录让普通的一天有了可以回看的轮廓。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 md:grid md:grid-cols-3 md:overflow-visible md:pb-0">
            {moments.map((moment) => (
              <article
                key={moment.period}
                className="flex min-w-[82%] snap-start flex-col gap-5 rounded-xl bg-secondary-foreground/5 p-5 ring-1 ring-secondary-foreground/15 md:min-w-0"
              >
                <h3 className="text-lg font-medium">{moment.period}</h3>
                <ul className="flex flex-col gap-5">
                  {moment.records.map((record) => {
                    const Icon = record.icon

                    return (
                      <li key={record.label} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                        <RecordIcon icon={Icon} size="sm" tone="inverse" />
                        <div className="flex min-w-0 flex-col gap-1">
                          <span className="text-sm font-medium">{record.label}</span>
                          <span className="text-sm leading-6 text-secondary-foreground/80">
                            {record.detail}
                          </span>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </article>
            ))}
          </div>
        </CardContent>
      </Card>
    </section>
  )
}
