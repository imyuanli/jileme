"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import useSWRMutation from "swr/mutation"

import { Button } from "@/components/ui/button"
import { RequestError, fetcher } from "@/lib/request"

export function LogoutButton() {
  const router = useRouter()
  const [message, setMessage] = useState("")
  const { trigger: logout, isMutating: isLoggingOut } = useSWRMutation<
    null,
    RequestError,
    string,
    undefined
  >("/api/auth/logout", fetcher.post, {
    throwOnError: false,
    onSuccess: () => {
      router.replace("/login")
      router.refresh()
    },
    onError: (logoutError) => setMessage(logoutError.message),
  })

  async function handleLogout() {
    setMessage("")
    await logout()
  }

  return (
    <div className="flex flex-col gap-2 sm:w-fit">
      <Button
        type="button"
        variant="outline"
        disabled={isLoggingOut}
        onClick={handleLogout}
        className="h-12 w-full rounded-full border-stone-300 bg-white/70 px-5 sm:w-fit"
      >
        {isLoggingOut ? "退出中..." : "退出登录"}
      </Button>
      {message ? <p className="text-sm text-destructive">{message}</p> : null}
    </div>
  )
}
