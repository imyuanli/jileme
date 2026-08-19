import { ArrowDownRightIcon } from "lucide-react"

import { LandingSectionHeading } from "@/components/landing/landing-section-heading"
import { RecordIcon } from "@/components/landing/record-icon"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const journey = [
  {
    number: "01",
    title: "记下一刻",
    description: "一笔花费、一段心情、一个念头，先把它留下来。",
  },
  {
    number: "02",
    title: "放回位置",
    description: "不同记录回到各自模块，需要时更容易找到。",
  },
  {
    number: "03",
    title: "连成一天",
    description: "账目、日记、目标与日程，在同一条时间线上相遇。",
  },
  {
    number: "04",
    title: "回看生活",
    description: "从零散记录里，看见习惯、变化和走过的路。",
  },
]

export function RecordJourney() {
  return (
    <section
      id="journey"
      aria-labelledby="journey-title"
      className="flex scroll-mt-8 flex-col gap-10 py-16"
    >
      <LandingSectionHeading
        id="journey-title"
        title="怎么记录"
        description="不用一开始就整理好人生。先留下此刻，再让一条条记录慢慢长成自己的生活轨迹。"
      />

      <ol className="flex flex-col gap-5">
        {journey.map((step, index) => (
          <li key={step.number}>
            <Card
              variant={index === 0 ? "primary" : "outline"}
              className="[--card-spacing:--spacing(5)]"
            >
              <CardHeader className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 sm:gap-6">
                <span className="font-mono text-2xl font-medium sm:text-3xl">{step.number}</span>
                <CardTitle role="heading" aria-level={3}>
                  {step.title}
                </CardTitle>
                <RecordIcon
                  icon={ArrowDownRightIcon}
                  size="sm"
                  tone={index === 0 ? "on-brand" : "neutral"}
                />
              </CardHeader>
              <CardContent>
                <p className="max-w-3xl leading-6 opacity-80">{step.description}</p>
              </CardContent>
            </Card>
          </li>
        ))}
      </ol>
    </section>
  )
}
