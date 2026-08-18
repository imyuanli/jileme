"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { ArrowRight, LogIn } from "lucide-react"
import { mutate as mutateCache } from "swr"
import useSWRMutation from "swr/mutation"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
        <CardTitle>有人邀请你共同记账</CardTitle>
        <CardDescription>
          加入后，你可以查看账本，并管理自己记录的账单。别人的账单只能查看。
        </CardDescription>
      </CardHeader>
      <CardContent>
        {message ? (
          <Alert variant="destructive">
            <AlertDescription>{message}</AlertDescription>
          </Alert>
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
            <ArrowRight data-icon="inline-end" />
          </Button>
        ) : (
          <Button
            size="lg"
            className="w-full"
            render={<Link href={`/login?next=${encodeURIComponent(invitePath)}`} />}
          >
            <LogIn data-icon="inline-start" />
            登录后接受邀请
          </Button>
        )}
      </CardContent>
      <CardFooter>
        <p className="text-center text-xs text-muted-foreground">
          同一个链接可以邀请多位成员；重复打开不会重复加入。
        </p>
      </CardFooter>
    </Card>
  )
}
