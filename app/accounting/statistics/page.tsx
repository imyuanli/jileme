import { BarChart3 } from "lucide-react"

export default function AccountingStatisticsPage() {
  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-xs sm:p-6">
      <BarChart3 className="mb-8 size-6 text-muted-foreground" aria-hidden="true" />
      <div className="flex max-w-xl flex-col gap-2">
        <p className="text-xs text-muted-foreground">记账统计</p>
        <h2 className="text-2xl font-semibold tracking-[-0.04em]">统计页待接入</h2>
        <p className="text-sm leading-6 text-muted-foreground">
          后续这里会汇总收支趋势、分类占比和月度对比。当前先占位，用于确认记账模块子页面结构。
        </p>
      </div>
    </section>
  )
}
