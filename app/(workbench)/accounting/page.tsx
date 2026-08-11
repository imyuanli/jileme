import Link from "next/link"
import { ArrowRight, CircleDollarSign, ListChecks, PieChart } from "lucide-react"

const features = [
  {
    title: "记一笔",
    description: "下一阶段实现收入、支出、分类、时间和备注。",
    icon: CircleDollarSign,
  },
  {
    title: "账单列表",
    description: "按日期查看所有记账记录，并支持筛选。",
    icon: ListChecks,
  },
  {
    title: "月度统计",
    description: "查看本月收入、支出、结余和分类占比。",
    icon: PieChart,
  },
]

export default function AccountingPage() {
  return (
    <div className="flex flex-col gap-5 sm:gap-6 lg:gap-8">
      <section className="rounded-[1.75rem] border border-border bg-card p-5 shadow-sm sm:rounded-[2rem] sm:p-7">
        <div className="flex max-w-2xl flex-col gap-3">
          <p className="text-xs font-medium text-muted-foreground">记账详情</p>
          <h1 className="text-3xl font-semibold leading-[1.05] tracking-[-0.05em] sm:text-5xl">
            收入、支出和预算，会在这里展开。
          </h1>
          <p className="text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
            当前是记账模块详情入口。下一阶段会接入账单新增、账单列表和月度统计。
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-3 lg:grid lg:grid-cols-3 lg:gap-4">
        {features.map((feature) => {
          const Icon = feature.icon

          return (
            <article
              key={feature.title}
              className="flex items-start gap-4 rounded-[1.5rem] border border-border bg-card p-4 shadow-sm sm:rounded-[1.75rem] sm:p-5 lg:flex-col lg:gap-0"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-muted text-foreground lg:mb-8">
                <Icon className="size-5" />
              </span>
              <div className="flex min-w-0 flex-col gap-1.5">
                <h2 className="text-lg font-semibold tracking-[-0.03em] sm:text-xl">
                  {feature.title}
                </h2>
                <p className="text-sm leading-6 text-muted-foreground">{feature.description}</p>
              </div>
            </article>
          )
        })}
      </section>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Link
          href="/record"
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm sm:w-fit"
        >
          从快捷记录进入
          <ArrowRight className="size-4" />
        </Link>
        <Link
          href="/modules"
          className="inline-flex h-12 w-full items-center justify-center rounded-full border border-border bg-card px-5 text-sm font-medium text-foreground sm:w-fit"
        >
          回到模块
        </Link>
      </div>
    </div>
  )
}
