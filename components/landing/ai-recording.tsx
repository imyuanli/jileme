import type { LucideIcon } from "lucide-react"
import {
  AppWindowIcon,
  MessageCircleIcon,
  PenLineIcon,
  ShieldCheckIcon,
} from "lucide-react"

import { LandingSectionHeading } from "@/components/landing/landing-section-heading"
import { RecordIcon } from "@/components/landing/record-icon"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

type AgentCapability = {
  description: string
  icon: LucideIcon
  title: string
}

const agentCapabilities: AgentCapability[] = [
  {
    title: "连接已开启的子 App",
    description: "小记根据你的表达找到对应功能，不需要先记住入口和操作步骤。",
    icon: AppWindowIcon,
  },
  {
    title: "AI 与手动双入口",
    description: "想说就说，想自己填也可以。两种方式都回到同一份生活数据。",
    icon: PenLineIcon,
  },
  {
    title: "操作范围由你控制",
    description: "小记只读取和操作已经打开的子 App，关闭的功能不会进入可用范围。",
    icon: ShieldCheckIcon,
  },
]

const conversation = [
  { speaker: "你", message: "昨晚睡了 7 个小时" },
  { speaker: "小记", message: "“记录”已开启。准备更新睡眠记录，确认后写入。" },
]

export function AiRecording() {
  return (
    <section
      id="xiaoji-ai"
      aria-labelledby="xiaoji-ai-title"
      className="flex scroll-mt-8 flex-col gap-10 py-16"
    >
      <LandingSectionHeading
        id="xiaoji-ai-title"
        title="小记 Agent"
        description="小记位于所有子 App 之上，理解你想做什么，再把信息送到已经开启的功能里。每次读取和操作都有清楚的范围。"
      />

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card variant="secondary" className="min-h-80 justify-between">
          <CardHeader>
            <Badge variant="outline">统一智能入口</Badge>
            <CardTitle className="mt-3 text-2xl sm:text-3xl" role="heading" aria-level={3}>
              你只管说，小记知道该放在哪里。
            </CardTitle>
            <CardDescription className="max-w-xl">
              一笔账、一段心情、一次睡眠或一个提醒，都可以从自然语言开始。
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-3 rounded-xl bg-secondary-foreground/5 p-4 ring-1 ring-secondary-foreground/15 sm:p-5">
              {conversation.map((item, index) => (
                <div
                  key={item.speaker}
                  className={
                    index === 0
                      ? "ml-auto max-w-[85%] rounded-xl bg-background px-4 py-3 text-foreground ring-1 ring-foreground/10"
                      : "max-w-[92%] rounded-xl bg-secondary-foreground px-4 py-3 text-secondary ring-1 ring-secondary-foreground/10"
                  }
                >
                  <span className="mb-1 block text-xs opacity-60">{item.speaker}</span>
                  <p className="leading-6">{item.message}</p>
                </div>
              ))}
            </div>
            <p className="text-xs leading-5 text-secondary-foreground/70">
              场景示意。实际能力以已经开放并由你开启的子 App 为准。
            </p>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          {agentCapabilities.map((capability) => (
            <Card
              key={capability.title}
              variant="outline"
              className="[--card-spacing:--spacing(5)]"
            >
              <CardHeader className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
                <RecordIcon icon={capability.icon} size="sm" tone="brand" />
                <div>
                  <CardTitle role="heading" aria-level={3}>
                    {capability.title}
                  </CardTitle>
                  <CardDescription className="mt-1 leading-6">
                    {capability.description}
                  </CardDescription>
                </div>
              </CardHeader>
            </Card>
          ))}
          <div className="flex items-center gap-3 rounded-xl bg-accent px-5 py-4 text-sm text-foreground ring-1 ring-primary/20">
            <RecordIcon icon={MessageCircleIcon} size="sm" tone="brand" />
            <p className="leading-6">也可以问小记今天发生了什么，回看自己的账目和生活轨迹。</p>
          </div>
        </div>
      </div>
    </section>
  )
}
