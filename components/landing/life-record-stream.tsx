import {
  CatIcon,
  ContactRoundIcon,
  DumbbellIcon,
  LaptopIcon,
  NotebookPenIcon,
  ReceiptTextIcon,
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
      { label: "睡眠记录", detail: "昨晚睡了 7 小时", icon: NotebookPenIcon },
    ],
  },
  {
    period: "下午",
    records: [
      { label: "健身记录", detail: "力量训练 45 分钟", icon: DumbbellIcon },
      { label: "小猫档案", detail: "完成本月驱虫", icon: CatIcon },
    ],
  },
  {
    period: "晚上",
    records: [
      { label: "资产", detail: "添加一台新电脑", icon: LaptopIcon },
      { label: "人际", detail: "记下朋友的生日", icon: ContactRoundIcon },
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
        description="多个子 App 各自管理不同信息，小记把已经开启的部分连接成属于你的生活轨迹。"
      />

      <Card variant="secondary" className="[--card-spacing:--spacing(5)]">
        <CardHeader>
          <Badge>场景示意</Badge>
          <CardTitle className="mt-3" role="heading" aria-level={3}>
            一天，会留下很多种痕迹。
          </CardTitle>
          <CardDescription className="max-w-2xl">
            账目、睡眠、健身、档案、资产和人际各归其位，需要时又能一起回看。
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
