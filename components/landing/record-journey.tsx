import { ArrowDownRightIcon } from "lucide-react"

import { LandingSectionHeading } from "@/components/landing/landing-section-heading"
import { RecordIcon } from "@/components/landing/record-icon"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const journey = [
  {
    number: "01",
    title: "打开需要的子 App",
    description: "在我的设置中开启需要的功能，关闭不适合自己的部分。",
  },
  {
    number: "02",
    title: "告诉小记或手动填写",
    description: "用自然语言快速表达，也可以进入子 App 精确创建和修改。",
  },
  {
    number: "03",
    title: "回到对应的子 App",
    description: "账目、心情、记录和档案各归其位，列表与详情保持清楚。",
  },
  {
    number: "04",
    title: "回看生活",
    description: "从已经开启的子 App 中查询历史，慢慢看见生活的变化。",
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
        title="按你的方式组合"
        description="子 App 的开关同时决定个人工作台和小记 Agent 的能力范围。需要什么就打开什么，记录不必变得臃肿。"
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
