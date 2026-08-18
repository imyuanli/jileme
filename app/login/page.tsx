import { redirect } from "next/navigation"

import { LoginForm } from "./login-form"
import { getCurrentUser } from "@/lib/server/auth"
import { getSafeNextPath } from "@/lib/safe-next-path"

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>
}) {
  const user = await getCurrentUser()
  const nextValue = (await searchParams).next
  const nextPath = getSafeNextPath(Array.isArray(nextValue) ? nextValue[0] : nextValue)

  if (user) {
    redirect(nextPath)
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#f6efe1] text-stone-950">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(180,83,9,0.22),transparent_28%),radial-gradient(circle_at_82%_12%,rgba(20,83,45,0.18),transparent_26%),linear-gradient(135deg,rgba(255,250,240,0.9),rgba(245,222,179,0.5))]" />
      <section className="relative mx-auto grid min-h-screen w-full max-w-6xl items-center gap-10 px-5 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:px-10">
        <div className="space-y-8">
          <div className="inline-flex rounded-full border border-stone-900/10 bg-white/45 px-4 py-2 text-sm text-stone-700 shadow-sm backdrop-blur">
            jileme · 记录生活的控制台
          </div>
          <div className="space-y-5">
            <h1 className="max-w-xl text-5xl font-semibold tracking-[-0.05em] text-stone-950 md:text-7xl">
              把每一笔生活，都放回自己的位置。
            </h1>
            <p className="max-w-lg text-lg leading-8 text-stone-700">
              现在先从记账开始。后续日记、打卡、日程、目标和笔记都会从控制台进入各自模块。
            </p>
          </div>
          <div className="grid max-w-xl gap-3 sm:grid-cols-3">
            {[
              ["记账", "已准备接入"],
              ["日记", "即将开放"],
              ["目标", "即将开放"],
            ].map(([title, status]) => (
              <div
                key={title}
                className="rounded-3xl border border-stone-900/10 bg-white/45 p-4 shadow-sm backdrop-blur"
              >
                <div className="text-base font-medium">{title}</div>
                <div className="mt-1 text-sm text-stone-600">{status}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="mx-auto w-full max-w-md">
          <LoginForm nextPath={nextPath} />
        </div>
      </section>
    </main>
  )
}
