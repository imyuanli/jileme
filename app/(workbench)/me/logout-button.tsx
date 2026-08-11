"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { RequestError, fetcher } from "@/lib/request"

function getErrorMessage(error: unknown) {
  if (error instanceof RequestError) {
    return error.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return "退出登录失败，请稍后再试"
}

export function LogoutButton() {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState("")

  async function handleLogout() {
    setPending(true)
    setMessage("")

    try {
      await fetcher.post<null>("/api/auth/logout")
      router.replace("/login")
      router.refresh()
    } catch (error) {
      setMessage(getErrorMessage(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-2 sm:w-fit">
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        onClick={handleLogout}
        className="h-12 w-full rounded-full border-stone-300 bg-white/70 px-5 sm:w-fit"
      >
        {pending ? "退出中..." : "退出登录"}
      </Button>
      {message ? <p className="text-sm text-destructive">{message}</p> : null}
    </div>
  )
}
