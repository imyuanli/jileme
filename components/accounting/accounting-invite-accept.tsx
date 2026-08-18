"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { ArrowRight, BookHeart, LogIn } from "lucide-react"
import { mutate as mutateCache } from "swr"
import useSWRMutation from "swr/mutation"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { fetcher, RequestError } from "@/lib/request"
import type {
  AcceptLedgerInviteRequest,
  AcceptLedgerInviteResponse,
} from "@/types/accounting-ledgers"

export function AccountingInviteAccept({ token, signedIn }: { token: string; signedIn: boolean }) {
  const router = useRouter()
  const [message, setMessage] = useState("")
  const invitePath = `/invite/accounting/${token}`
  const { trigger: acceptInvite, isMutating: isAccepting } = useSWRMutation<
    AcceptLedgerInviteResponse,
    RequestError,
    string,
    AcceptLedgerInviteRequest
  >("/api/accounting/ledgers/invites/accept", fetcher.post, {
    throwOnError: false,
    onSuccess: async (result) => {
      await Promise.all([
        mutateCache(
          (key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/list?")
        ),
        mutateCache("/api/accounting/ledgers/options"),
      ])
      router.replace(`/accounting/ledgers/${result.ledgerId}`)
      router.refresh()
    },
    onError: (acceptError) => setMessage(acceptError.message),
  })

  async function handleAccept() {
    setMessage("")
    await acceptInvite({ token })
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <span className="mb-3 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <BookHeart />
        </span>
        <CardTitle className="text-xl">有人邀请你共同记账</CardTitle>
        <CardDescription>
          加入后，你可以查看账本，并管理自己记录的账单。别人的账单只能查看。
        </CardDescription>
      </CardHeader>
      <CardContent>
        {message ? (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {message}
          </p>
        ) : null}
        {signedIn ? (
          <Button
            type="button"
            size="lg"
            onClick={handleAccept}
            disabled={isAccepting}
            className="w-full"
          >
            {isAccepting ? "正在加入" : "接受邀请"}
            <ArrowRight />
          </Button>
        ) : (
          <Button
            size="lg"
            className="w-full"
            render={<Link href={`/login?next=${encodeURIComponent(invitePath)}`} />}
          >
            <LogIn />
            登录后接受邀请
          </Button>
        )}
        <p className="text-center text-xs text-muted-foreground">
          同一个链接可以邀请多位成员；重复打开不会重复加入。
        </p>
      </CardContent>
    </Card>
  )
}
