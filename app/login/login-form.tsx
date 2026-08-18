"use client"

import { type FormEvent, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight } from "lucide-react"
import useSWRMutation from "swr/mutation"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RequestError, fetcher } from "@/lib/request"
import type { LoginRequest, LoginResponse } from "@/types/user"

type LoginFormProps = {
  nextPath?: string
}

export function LoginForm({ nextPath = "/console" }: LoginFormProps) {
  const router = useRouter()
  const [message, setMessage] = useState("")
  const { trigger: login, isMutating: isLoggingIn } = useSWRMutation<
    LoginResponse,
    RequestError,
    string,
    LoginRequest
  >("/api/auth/login", fetcher.post, {
    throwOnError: false,
    onSuccess: () => {
      router.replace(nextPath)
      router.refresh()
    },
    onError: (loginError) => setMessage(loginError.message),
  })

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get("email") ?? "").trim()
    const password = String(formData.get("password") ?? "")

    setMessage("")
    await login({ email, password })
  }

  return (
    <Card className="border-stone-900/10 bg-[#fffaf0]/90 shadow-2xl shadow-stone-950/10 backdrop-blur">
      <CardHeader className="gap-2">
        <CardTitle className="text-2xl font-semibold tracking-tight text-stone-950">
          登录 jileme
        </CardTitle>
        <CardDescription className="text-stone-600">
          先用邮箱和密码进入你的记录控制台。
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="email">邮箱</FieldLabel>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                className="h-11 border-stone-300 bg-white/80"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="password">密码</FieldLabel>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="输入密码"
                required
                className="h-11 border-stone-300 bg-white/80"
              />
            </Field>
          </FieldGroup>

          {message ? <FieldError>{message}</FieldError> : null}

          <Button
            type="submit"
            disabled={isLoggingIn}
            className="h-11 w-full rounded-full bg-stone-950 text-[#fffaf0] hover:bg-stone-800"
          >
            {isLoggingIn ? "登录中..." : "进入控制台"}
            <ArrowRight />
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
