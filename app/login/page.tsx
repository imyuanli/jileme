import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { LoginForm } from "./login-form"
import Logo from "@/components/logo"
import { getSafeNextPath } from "@/lib/safe-next-path"
import { getCurrentUser } from "@/lib/server/auth"

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
}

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
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
      <section className="flex w-full max-w-sm flex-col items-center gap-6">
        <Logo href="/" />
        <LoginForm nextPath={nextPath} />
        <p className="text-center text-sm text-muted-foreground">记录生活，从这一刻开始。</p>
      </section>
    </main>
  )
}
