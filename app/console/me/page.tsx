import { Mail, ShieldCheck } from "lucide-react"

import { LogoutButton } from "./logout-button"
import { requireCurrentUser } from "@/lib/server/auth"

export default async function MePage() {
  const user = await requireCurrentUser()

  return (
    <div className="flex flex-col gap-5 sm:gap-6 lg:gap-8">
      <section className="rounded-[1.75rem] border border-stone-900/10 bg-[#fffaf0]/85 p-5 shadow-sm sm:rounded-[2rem] sm:p-8">
        <div className="flex max-w-2xl flex-col gap-3">
          <p className="text-xs font-medium text-stone-500">我的</p>
          <h1 className="text-3xl font-semibold leading-[1.05] tracking-[-0.05em] sm:text-5xl lg:text-6xl">
            账号、数据和偏好
          </h1>
          <p className="text-sm leading-6 text-stone-600 sm:text-base sm:leading-7">
            当前阶段先支持查看登录账号和退出登录。之后模块管理、数据备份和主题偏好也会放在这里。
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-3 md:grid md:grid-cols-2 md:gap-4">
        <div className="rounded-[1.5rem] border border-stone-900/10 bg-white/65 p-4 shadow-sm sm:rounded-[1.75rem] sm:p-5">
          <div className="flex items-start gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-900/10 text-emerald-900">
              <Mail className="size-5" />
            </span>
            <div className="flex min-w-0 flex-col gap-1.5">
              <h2 className="text-lg font-semibold tracking-[-0.03em] sm:text-xl">当前账号</h2>
              <p className="truncate text-sm leading-6 text-stone-600">{user.email}</p>
            </div>
          </div>
        </div>
        <div className="rounded-[1.5rem] border border-stone-900/10 bg-white/65 p-4 shadow-sm sm:rounded-[1.75rem] sm:p-5">
          <div className="flex items-start gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-900/10 text-emerald-900">
              <ShieldCheck className="size-5" />
            </span>
            <div className="flex min-w-0 flex-col gap-1.5">
              <h2 className="text-lg font-semibold tracking-[-0.03em] sm:text-xl">登录安全</h2>
              <p className="text-sm leading-6 text-stone-600">
                当前仅启用邮箱密码登录，更多安全设置后续补充。
              </p>
            </div>
          </div>
        </div>
      </section>

      <LogoutButton />
    </div>
  )
}
