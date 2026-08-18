"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Copy, Link2, RotateCcw, Settings2, Trash2, UserRound, Users } from "lucide-react"
import useSWR, { mutate as mutateCache } from "swr"
import useSWRMutation from "swr/mutation"

import { AppHeader } from "@/components/app/app-header"
import { AccountingBudget } from "@/components/accounting/accounting-budget"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { fetcher, RequestError } from "@/lib/request"
import type {
  AccountingLedgerMember,
  AccountingLedgerSettingsData,
  DeleteLedgerRequest,
  DeleteLedgerResponse,
  RemoveLedgerMemberRequest,
  RemoveLedgerMemberResponse,
  ResetLedgerInviteRequest,
  ResetLedgerInviteResponse,
  UpdateLedgerRequest,
  UpdateLedgerResponse,
} from "@/types/accounting-ledgers"

export function AccountingLedgerSettings({ ledgerId }: { ledgerId: string }) {
  const router = useRouter()
  const { data, error, isLoading, mutate } = useSWR<AccountingLedgerSettingsData>(
    `/api/accounting/ledgers/settings?ledgerId=${ledgerId}`,
    fetcher.get
  )
  const [nameDraft, setNameDraft] = useState<string | null>(null)
  const [nameMessage, setNameMessage] = useState("")
  const [inviteMessage, setInviteMessage] = useState("")
  const [memberToRemove, setMemberToRemove] = useState<AccountingLedgerMember | null>(null)
  const [memberMessage, setMemberMessage] = useState("")
  const [resetOpen, setResetOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteMessage, setDeleteMessage] = useState("")

  const { trigger: renameLedger, isMutating: isRenaming } = useSWRMutation<
    UpdateLedgerResponse,
    RequestError,
    string,
    UpdateLedgerRequest
  >("/api/accounting/ledgers/update", fetcher.post, {
    throwOnError: false,
    onSuccess: async () => {
      setNameDraft(null)
      setNameMessage("名称已保存")
      await Promise.all([
        mutate(),
        mutateCache(
          (key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/list?")
        ),
        mutateCache(
          (key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/detail?")
        ),
        mutateCache("/api/accounting/ledgers/options"),
        mutateCache(
          (key) => typeof key === "string" && key.startsWith("/api/accounting/overview?")
        ),
      ])
    },
    onError: (renameError) => setNameMessage(renameError.message),
  })
  const { trigger: removeMember, isMutating: isRemovingMember } = useSWRMutation<
    RemoveLedgerMemberResponse,
    RequestError,
    string,
    RemoveLedgerMemberRequest
  >("/api/accounting/ledgers/members/remove", fetcher.post, {
    throwOnError: false,
    onSuccess: async () => {
      await Promise.all([
        mutate(),
        mutateCache(
          (key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/list?")
        ),
        mutateCache(
          (key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/detail?")
        ),
        mutateCache("/api/accounting/ledgers/options"),
      ])
      setMemberToRemove(null)
    },
    onError: (removeError) => setMemberMessage(removeError.message),
  })
  const { trigger: resetInvite, isMutating: isResettingInvite } = useSWRMutation<
    ResetLedgerInviteResponse,
    RequestError,
    string,
    ResetLedgerInviteRequest
  >("/api/accounting/ledgers/invites/reset", fetcher.post, {
    throwOnError: false,
    onSuccess: async () => {
      await mutate()
      setInviteMessage("新链接已生效，旧链接已失效")
      setResetOpen(false)
    },
    onError: (resetError) => {
      setInviteMessage(resetError.message)
      setResetOpen(false)
    },
  })
  const { trigger: deleteLedger, isMutating: isDeleting } = useSWRMutation<
    DeleteLedgerResponse,
    RequestError,
    string,
    DeleteLedgerRequest
  >("/api/accounting/ledgers/delete", fetcher.post, {
    throwOnError: false,
    onSuccess: async () => {
      await Promise.all([
        mutateCache(
          (key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/list?")
        ),
        mutateCache(
          (key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/detail?"),
          undefined,
          { revalidate: false }
        ),
        mutateCache(
          (key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/settings?"),
          undefined,
          { revalidate: false }
        ),
        mutateCache("/api/accounting/ledgers/options"),
        mutateCache(
          (key) => typeof key === "string" && key.startsWith("/api/accounting/overview?")
        ),
      ])
      router.replace("/accounting/ledgers")
    },
    onError: (deleteError) => setDeleteMessage(deleteError.message),
  })

  async function handleRename() {
    const nextName = (nameDraft ?? data?.ledger.name ?? "").trim()
    if (!nextName || nextName.length > 40) {
      setNameMessage("账本名称需要 1 至 40 个字")
      return
    }
    setNameMessage("")
    await renameLedger({ ledgerId, name: nextName })
  }

  async function handleCopyInvite() {
    if (!data) return
    const inviteUrl = new URL(data.invitePath, window.location.origin).toString()
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setInviteMessage("邀请链接已复制")
    } catch {
      setInviteMessage("复制失败，请长按链接手动复制")
    }
  }

  async function handleRemoveMember() {
    if (!memberToRemove) return
    setMemberMessage("")
    await removeMember({ ledgerId, userId: memberToRemove.userId })
  }

  async function handleResetInvite() {
    setInviteMessage("")
    await resetInvite({ ledgerId })
  }

  async function handleDelete() {
    setDeleteMessage("")
    await deleteLedger({ ledgerId })
  }

  if (isLoading) {
    return (
      <div className="min-h-full">
        <AppHeader title="账本设置" backLabel="返回账本" />
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="mx-auto grid w-full max-w-5xl gap-5 lg:grid-cols-2">
            <Skeleton className="h-96" />
            <Skeleton className="h-96" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-full">
        <AppHeader title="账本设置" backLabel="返回账本" />
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-3xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error?.message ?? "读取账本设置失败"}
          </div>
        </div>
      </div>
    )
  }

  const inviteUrl =
    typeof window === "undefined"
      ? data.invitePath
      : new URL(data.invitePath, window.location.origin).toString()

  return (
    <div className="min-h-full">
      <AppHeader title="账本设置" backLabel="返回账本" />

      <div className="mx-auto grid w-full max-w-5xl gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:p-8">
        <Card className="border-2 border-foreground shadow-[4px_4px_0_var(--foreground)]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings2 />
              账本信息
            </CardTitle>
            <CardDescription>名称、预算和账本本身的管理都集中在这里。</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <Field>
              <FieldLabel htmlFor="settings-ledger-name">账本名称</FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id="settings-ledger-name"
                  value={nameDraft ?? data.ledger.name}
                  onChange={(event) => setNameDraft(event.target.value)}
                  maxLength={40}
                  disabled={isRenaming}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton onClick={handleRename} disabled={isRenaming}>
                    {isRenaming ? <Spinner data-icon="inline-start" /> : null}
                    {isRenaming ? "保存中" : "保存"}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              {nameMessage ? <p className="text-xs text-muted-foreground">{nameMessage}</p> : null}
            </Field>

            <Separator />

            <section aria-labelledby="ledger-budget-title">
              <div className="mb-3">
                <h2 id="ledger-budget-title" className="font-medium">
                  共享预算
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  所有成员看到同一份预算进度，只有创建人可以调整。
                </p>
              </div>
              <AccountingBudget budget={data.budget} ledgerId={ledgerId} onChanged={mutate} />
            </section>

            <Separator />

            <section aria-labelledby="ledger-danger-title">
              <h2 id="ledger-danger-title" className="font-medium text-destructive">
                危险操作
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                删除账本会清除成员和归属关系，但不会删除任何人的原始账单。
              </p>
              <Button
                type="button"
                variant="destructive"
                className="mt-3"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 data-icon="inline-start" />
                删除账本
              </Button>
            </section>
          </CardContent>
        </Card>

        <Card className="border-2 border-foreground shadow-[4px_4px_0_var(--foreground)]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users />
              共同记账
            </CardTitle>
            <CardDescription>被邀请的人都是共同编辑者，可以管理自己记录的账单。</CardDescription>
            <CardAction>
              <Badge variant="outline">{data.members.length} 人</Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <section aria-labelledby="invite-link-title">
              <div className="mb-3 flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center bg-primary/10 text-primary">
                  <Link2 className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 id="invite-link-title" className="font-medium">
                    一个长期邀请链接
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    可重复邀请多人；重置后，旧链接会立即失效。
                  </p>
                </div>
              </div>
              <InputGroup>
                <InputGroupInput value={inviteUrl} readOnly aria-label="邀请链接" />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-xs"
                    onClick={handleCopyInvite}
                    aria-label="复制邀请链接"
                    title="复制邀请链接"
                  >
                    <Copy />
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  {inviteMessage || "链接不会因被使用而变化。"}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setResetOpen(true)}
                >
                  <RotateCcw data-icon="inline-start" />
                  重置链接
                </Button>
              </div>
            </section>

            <Separator />

            <section aria-labelledby="ledger-members-title">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h2 id="ledger-members-title" className="font-medium">
                    账本成员
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    共同编辑者不能进入设置，也不能管理其他成员。
                  </p>
                </div>
              </div>
              <div className="flex flex-col divide-y divide-border border border-border">
                {data.members.map((member) => (
                  <div key={member.userId} className="flex min-w-0 items-center gap-3 p-3">
                    <Avatar className="size-9">
                      <AvatarFallback>
                        <UserRound aria-hidden="true" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        {member.displayName}
                        {member.isCurrentUser ? "（我）" : ""}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {member.role === "owner" ? "创建人" : "共同编辑者"}
                      </p>
                    </div>
                    {member.role === "owner" ? (
                      <Badge>创建人</Badge>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setMemberToRemove(member)}
                        aria-label={`移除 ${member.displayName}`}
                        title="移除成员"
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              {memberMessage ? <FieldError className="mt-3">{memberMessage}</FieldError> : null}
            </section>
          </CardContent>
        </Card>
      </div>

      <AlertDialog
        open={Boolean(memberToRemove)}
        onOpenChange={(open) => !open && setMemberToRemove(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>移除这位共同编辑者？</AlertDialogTitle>
            <AlertDialogDescription>
              移除 {memberToRemove?.displayName ?? "该成员"} 后，对方将无法继续访问这个账本。
              对方创建的原始账单不会被删除。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleRemoveMember} disabled={isRemovingMember}>
              {isRemovingMember ? "移除中" : "确认移除"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>重置邀请链接？</AlertDialogTitle>
            <AlertDialogDescription>
              新链接会立即生成，已经发出的旧链接将无法继续加入账本。现有成员不受影响。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleResetInvite} disabled={isResettingInvite}>
              {isResettingInvite ? "重置中" : "确认重置"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除“{data.ledger.name}”？</AlertDialogTitle>
            <AlertDialogDescription>
              账本、成员和归属关系会被删除，但所有原始账单都会保留。此操作无法撤销。
            </AlertDialogDescription>
            {deleteMessage ? <p className="text-sm text-destructive">{deleteMessage}</p> : null}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? "删除中" : "确认删除"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
