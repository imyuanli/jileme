"use client"

import { type FormEvent, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { REGEXP_ONLY_DIGITS } from "input-otp"
import useSWRMutation from "swr/mutation"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { Spinner } from "@/components/ui/spinner"
import { fetcher, RequestError } from "@/lib/request"
import type {
  LoginRequest,
  LoginResponse,
  SendEmailOtpRequest,
  SendEmailOtpResponse,
  VerifyEmailOtpRequest,
  VerifyEmailOtpResponse,
} from "@/types/user"

type LoginFormProps = {
  nextPath?: string
}

type LoginMethod = "otp" | "password"
type OtpStep = "email" | "verify"

export function LoginForm({ nextPath = "/console" }: LoginFormProps) {
  const router = useRouter()
  const [method, setMethod] = useState<LoginMethod>("otp")
  const [otpStep, setOtpStep] = useState<OtpStep>("email")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [token, setToken] = useState("")
  const [message, setMessage] = useState("")
  const [resendSeconds, setResendSeconds] = useState(0)

  function finishLogin() {
    router.replace(nextPath)
    router.refresh()
  }

  const { trigger: login, isMutating: isLoggingIn } = useSWRMutation<
    LoginResponse,
    RequestError,
    string,
    LoginRequest
  >("/api/auth/login", fetcher.post, {
    throwOnError: false,
    onSuccess: finishLogin,
    onError: (loginError) => setMessage(loginError.message),
  })

  const { trigger: sendOtp, isMutating: isSendingOtp } = useSWRMutation<
    SendEmailOtpResponse,
    RequestError,
    string,
    SendEmailOtpRequest
  >("/api/auth/email-otp/send", fetcher.post, {
    throwOnError: false,
    onSuccess: (data) => {
      setEmail(data.email)
      setToken("")
      setOtpStep("verify")
      setResendSeconds(data.resendAfterSeconds)
      setMessage("")
    },
    onError: (sendError) => setMessage(sendError.message),
  })

  const { trigger: verifyOtp, isMutating: isVerifyingOtp } = useSWRMutation<
    VerifyEmailOtpResponse,
    RequestError,
    string,
    VerifyEmailOtpRequest
  >("/api/auth/email-otp/verify", fetcher.post, {
    throwOnError: false,
    onSuccess: finishLogin,
    onError: (verifyError) => setMessage(verifyError.message),
  })

  useEffect(() => {
    if (resendSeconds <= 0) return

    const timer = window.setInterval(() => {
      setResendSeconds((seconds) => Math.max(0, seconds - 1))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [resendSeconds])

  async function handleSendOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage("")
    await sendOtp({ email: email.trim() })
  }

  async function handleVerifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage("")
    await verifyOtp({ email, token })
  }

  async function handlePasswordLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage("")
    await login({ email: email.trim(), password })
  }

  async function handleResendOtp() {
    setMessage("")
    await sendOtp({ email })
  }

  function switchMethod(nextMethod: LoginMethod) {
    setMethod(nextMethod)
    setMessage("")
  }

  function changeEmail() {
    setOtpStep("email")
    setToken("")
    setResendSeconds(0)
    setMessage("")
  }

  const isBusy = isLoggingIn || isSendingOtp || isVerifyingOtp

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>{method === "otp" ? "邮箱验证码登录" : "密码登录"}</CardTitle>
        <CardDescription>
          {method === "otp"
            ? otpStep === "email"
              ? "输入邮箱，我们会发送 6 位验证码。"
              : `验证码已发送至 ${email}`
            : "使用邮箱和密码登录。"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {method === "otp" && otpStep === "email" ? (
          <form onSubmit={handleSendOtp} className="flex flex-col gap-6">
            <FieldGroup>
              <Field data-invalid={Boolean(message)}>
                <FieldLabel htmlFor="otp-email">邮箱</FieldLabel>
                <Input
                  id="otp-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={Boolean(message)}
                />
                {message ? <FieldError>{message}</FieldError> : null}
              </Field>
            </FieldGroup>

            <Button type="submit" disabled={isSendingOtp} className="w-full">
              {isSendingOtp ? <Spinner data-icon="inline-start" /> : null}
              {isSendingOtp ? "发送中" : "获取验证码"}
            </Button>

            <FieldSeparator>或</FieldSeparator>
            <Button
              type="button"
              variant="link"
              disabled={isBusy}
              className="self-center"
              onClick={() => switchMethod("password")}
            >
              使用密码登录
            </Button>
          </form>
        ) : null}

        {method === "otp" && otpStep === "verify" ? (
          <form onSubmit={handleVerifyOtp} className="flex flex-col gap-6">
            <FieldGroup>
              <Field data-invalid={Boolean(message)}>
                <FieldLabel htmlFor="email-otp">验证码</FieldLabel>
                <InputOTP
                  id="email-otp"
                  maxLength={8}
                  pattern={REGEXP_ONLY_DIGITS}
                  autoComplete="one-time-code"
                  value={token}
                  onChange={(value) => {
                    setToken(value)
                    setMessage("")
                  }}
                  aria-invalid={Boolean(message)}
                  aria-label="6 位邮箱验证码"
                  containerClassName="w-full"
                >
                  <InputOTPGroup className="grid w-full grid-cols-6">
                    {Array.from({ length: 6 }, (_, index) => (
                      <InputOTPSlot key={index} index={index} className="w-full" />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
                <FieldDescription>请输入邮件中的 6 位数字验证码。</FieldDescription>
                {message ? <FieldError>{message}</FieldError> : null}
              </Field>
            </FieldGroup>

            <Button
              type="submit"
              disabled={token.length !== 6 || isVerifyingOtp}
              className="w-full"
            >
              {isVerifyingOtp ? <Spinner data-icon="inline-start" /> : null}
              {isVerifyingOtp ? "验证中" : "验证并登录"}
            </Button>

            <div className="flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="link"
                size="sm"
                disabled={resendSeconds > 0 || isSendingOtp}
                onClick={handleResendOtp}
              >
                {isSendingOtp ? <Spinner data-icon="inline-start" /> : null}
                {resendSeconds > 0 ? `重新发送（${resendSeconds} 秒）` : "重新发送"}
              </Button>
              <Button
                type="button"
                variant="link"
                size="sm"
                disabled={isBusy}
                onClick={changeEmail}
              >
                更换邮箱
              </Button>
            </div>
          </form>
        ) : null}

        {method === "password" ? (
          <form onSubmit={handlePasswordLogin} className="flex flex-col gap-6">
            <FieldGroup>
              <Field data-invalid={Boolean(message)}>
                <FieldLabel htmlFor="password-email">邮箱</FieldLabel>
                <Input
                  id="password-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={Boolean(message)}
                />
              </Field>
              <Field data-invalid={Boolean(message)}>
                <FieldLabel htmlFor="password">密码</FieldLabel>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="输入密码"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-invalid={Boolean(message)}
                />
                {message ? <FieldError>{message}</FieldError> : null}
              </Field>
            </FieldGroup>

            <Button type="submit" disabled={isLoggingIn} className="w-full">
              {isLoggingIn ? <Spinner data-icon="inline-start" /> : null}
              {isLoggingIn ? "登录中" : "登录"}
            </Button>

            <FieldSeparator>或</FieldSeparator>
            <Button
              type="button"
              variant="link"
              disabled={isBusy}
              className="self-center"
              onClick={() => switchMethod("otp")}
            >
              使用邮箱验证码登录
            </Button>
          </form>
        ) : null}
      </CardContent>
    </Card>
  )
}
