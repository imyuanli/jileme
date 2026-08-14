import { Settings2 } from "lucide-react"

export default function AccountingSettingPage() {
  return (
    <section className="rounded-lg border border-border bg-card p-5 shadow-xs sm:p-6">
      <Settings2 className="mb-8 size-6 text-muted-foreground" aria-hidden="true" />
      <div className="flex max-w-xl flex-col gap-2">
        <p className="text-xs text-muted-foreground">记账设置</p>
        <h2 className="text-2xl font-semibold tracking-[-0.04em]">设置页待接入</h2>
        <p className="text-sm leading-6 text-muted-foreground">
          后续这里会放预算、账本、分类和默认记录偏好。当前先占位，用于确认记账模块子页面结构。
        </p>
      </div>
    </section>
  )
}
