import { Award, CalendarCheck, CircleDollarSign, HeartPulse, Target } from "lucide-react"

const insightCards = [
  { title: "本月记账", value: "¥1,628", description: "本月支出概览占位", icon: CircleDollarSign },
  { title: "打卡完成率", value: "67%", description: "习惯趋势后续接入", icon: CalendarCheck },
  { title: "心情趋势", value: "未记录", description: "情绪曲线后续生成", icon: HeartPulse },
  { title: "目标进度", value: "12%", description: "目标推进后续汇总", icon: Target },
]

export default function InsightsPage() {
  return (
    <div className="flex flex-col gap-5 sm:gap-6 lg:gap-8">
      <section className="rounded-[1.75rem] border border-border bg-card p-5 shadow-sm sm:rounded-[2rem] sm:p-7">
        <div className="flex max-w-2xl flex-col gap-3">
          <p className="text-xs font-medium text-muted-foreground">洞察</p>
          <h1 className="text-3xl font-semibold leading-[1.05] tracking-[-0.05em] sm:text-5xl">
            把记录变成回看生活的线索。
          </h1>
          <p className="text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
            第一阶段先放记录概览和成就系统占位，后续接入真实统计与月报。
          </p>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {insightCards.map((card) => {
          const Icon = card.icon

          return (
            <article
              key={card.title}
              className="rounded-[1.5rem] border border-border bg-card p-4 shadow-sm sm:rounded-[1.75rem] sm:p-5"
            >
              <Icon className="mb-8 size-5 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">{card.title}</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-[-0.04em]">{card.value}</h2>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">{card.description}</p>
            </article>
          )
        })}
      </section>

      <section className="rounded-[1.75rem] border border-border bg-primary p-5 text-primary-foreground shadow-sm sm:rounded-[2rem] sm:p-7">
        <Award className="mb-10 size-6 opacity-80" />
        <div className="flex max-w-xl flex-col gap-2">
          <h2 className="text-2xl font-semibold tracking-[-0.04em]">成就系统占位</h2>
          <p className="text-sm leading-6 opacity-75">
            未来可以把连续记录、预算达成、打卡坚持和目标推进做成轻量成就。
          </p>
        </div>
      </section>
    </div>
  )
}
