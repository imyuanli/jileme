"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Copy, Link2, LogOut, Settings2, Trash2, UserRound, Users } from "lucide-react"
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
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { fetcher, RequestError } from "@/lib/request"
import type {
  AccountingLedgerMember,
  AccountingLedgerMemberRole,
  AccountingLedgerSettingsData,
  CreateLedgerInviteRequest,
  CreateLedgerInviteResponse,
  DeleteLedgerRequest,
  DeleteLedgerResponse,
  RemoveLedgerMemberRequest,
  RemoveLedgerMemberResponse,
  RevokeLedgerInviteRequest,
  RevokeLedgerInviteResponse,
  UpdateLedgerMemberRequest,
  UpdateLedgerMemberResponse,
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
  const [inviteRole, setInviteRole] = useState<AccountingLedgerMemberRole>("editor")
  const [inviteUrl, setInviteUrl] = useState("")
  const [inviteMessage, setInviteMessage] = useState("")
  const [memberToRemove, setMemberToRemove] = useState<AccountingLedgerMember | null>(null)
  const [memberMessage, setMemberMessage] = useState("")
  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null)
  const [revokingInviteId, setRevokingInviteId] = useState<string | null>(null)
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
  const { trigger: updateMember, isMutating: isUpdatingMember } = useSWRMutation<
    UpdateLedgerMemberResponse,
    RequestError,
    string,
    UpdateLedgerMemberRequest
  >("/api/accounting/ledgers/members/update", fetcher.post, {
    throwOnError: false,
    onSuccess: async () => {
      await mutate()
      setUpdatingMemberId(null)
    },
    onError: (memberError) => {
      setMemberMessage(memberError.message)
      setUpdatingMemberId(null)
    },
  })
  const { trigger: removeMember, isMutating: isRemovingMember } = useSWRMutation<
    RemoveLedgerMemberResponse,
    RequestError,
    string,
    RemoveLedgerMemberRequest
  >("/api/accounting/ledgers/members/remove", fetcher.post, {
    throwOnError: false,
    onSuccess: async () => {
      if (memberToRemove?.isCurrentUser) {
        await Promise.all([
          mutateCache(
            (key) => typeof key === "string" && key.startsWith("/api/accounting/ledgers/list?")
          ),
          mutateCache("/api/accounting/ledgers/options"),
        ])
        router.replace("/accounting/ledgers")
        return
      }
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
    onError: (memberError) => setMemberMessage(memberError.message),
  })
  const { trigger: createInvite, isMutating: isCreatingInvite } = useSWRMutation<
    CreateLedgerInviteResponse,
    RequestError,
    string,
    CreateLedgerInviteRequest
  >("/api/accounting/ledgers/invites/create", fetcher.post, {
    throwOnError: false,
    onSuccess: async (result) => {
      setInviteUrl(`${window.location.origin}${result.invitePath}`)
      setInviteMessage("邀请链接已生成，7 天内可使用一次")
      await mutate()
    },
    onError: (inviteError) => setInviteMessage(inviteError.message),
  })
  const { trigger: revokeInvite, isMutating: isRevokingInvite } = useSWRMutation<
    RevokeLedgerInviteResponse,
    RequestError,
    string,
    RevokeLedgerInviteRequest
  >("/api/accounting/ledgers/invites/revoke", fetcher.post, {
    throwOnError: false,
    onSuccess: async () => {
      await mutate()
      setRevokingInviteId(null)
    },
    onError: (inviteError) => {
      setInviteMessage(inviteError.message)
      setRevokingInviteId(null)
    },
  })

  const isOwner = data?.ledger.role === "owner"
  async function handleRename() {
    const nextName = (nameDraft ?? data?.ledger.name ?? "").trim()
    if (!nextName || nextName.length > 40) {
      setNameMessage("账本名称需要 1 至 40 个字")
      return
    }
    setNameMessage("")
    await renameLedger({ ledgerId, name: nextName })
  }

  async function handleCreateInvite() {
    setInviteMessage("")
    await createInvite({ ledgerId, role: inviteRole })
  }

  async function handleRemoveMember() {
    if (!memberToRemove) return
    setMemberMessage("")
    await removeMember({ ledgerId, userId: memberToRemove.userId })
  }

  async function handleDelete() {
    setDeleteMessage("")
    await deleteLedger({ ledgerId })
  }

  if (isLoading)
    return (
      <div className="min-h-full">
        <AppHeader title="账本设置" backLabel="返回账本" />
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="mx-auto grid w-full max-w-3xl gap-4">
            <Skeleton className="h-20" />
            <Skeleton className="h-52" />
            <Skeleton className="h-52" />
          </div>
        </div>
      </div>
    )
  if (error || !data)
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

  return (
    <div className="min-h-full">
      <AppHeader title="账本设置" backLabel="返回账本" />

      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-4 sm:p-6 lg:p-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings2 className="size-4" />
              基本信息
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Field>
              <FieldLabel htmlFor="settings-ledger-name">账本名称</FieldLabel>
              <div className="flex gap-2">
                <Input
                  id="settings-ledger-name"
                  value={nameDraft ?? data.ledger.name}
                  onChange={(event) => setNameDraft(event.target.value)}
                  maxLength={40}
                  disabled={!isOwner || isRenaming}
                />
                <Button type="button" onClick={handleRename} disabled={!isOwner || isRenaming}>
                  {isRenaming ? "保存中" : "保存"}
                </Button>
              </div>
              {!isOwner ? (
                <p className="text-xs text-muted-foreground">只有所有者可以修改名称。</p>
              ) : null}
              {nameMessage ? <p className="text-xs text-muted-foreground">{nameMessage}</p> : null}
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>预算</CardTitle>
          </CardHeader>
          <CardContent>
            {isOwner ? (
              <AccountingBudget budget={data.budget} ledgerId={ledgerId} onChanged={mutate} />
            ) : (
              <p className="text-sm text-muted-foreground">
                预算由账本所有者管理。当前
                {data.budget
                  ? `额度为 ¥${(data.budget.amountCents / 100).toFixed(2)}`
                  : "未设置预算"}
                。
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="size-4" />
              成员
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border rounded-md border border-border">
              {data.members.map((member) => (
                <div key={member.userId} className="flex items-center gap-3 p-3">
                  <span className="flex size-9 items-center justify-center rounded-full bg-muted">
                    <UserRound className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {member.displayName}
                      {member.isCurrentUser ? "（我）" : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {member.role === "owner"
                        ? "所有者"
                        : member.role === "editor"
                          ? "可记账成员"
                          : "只读成员"}
                    </p>
                  </div>
                  {isOwner && member.role !== "owner" ? (
                    <Select
                      value={member.role}
                      disabled={isUpdatingMember}
                      onValueChange={(value) => {
                        if (value === "editor" || value === "viewer") {
                          setUpdatingMemberId(member.userId)
                          setMemberMessage("")
                          void updateMember({ ledgerId, userId: member.userId, role: value })
                        }
                      }}
                    >
                      <SelectTrigger size="sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="editor">可记账</SelectItem>
                        <SelectItem value="viewer">只读</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : null}
                  {isUpdatingMember && updatingMemberId === member.userId ? (
                    <span className="text-xs text-muted-foreground">保存中</span>
                  ) : null}
                  {(isOwner && member.role !== "owner") ||
                  (member.isCurrentUser && member.role !== "owner") ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setMemberToRemove(member)}
                      aria-label={member.isCurrentUser ? "退出账本" : "移除成员"}
                    >
                      {member.isCurrentUser ? <LogOut /> : <Trash2 />}
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
            {memberMessage ? <p className="text-sm text-destructive">{memberMessage}</p> : null}
          </CardContent>
        </Card>

        {isOwner ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Link2 className="size-4" />
                邀请成员
              </CardTitle>
              <p className="text-sm text-muted-foreground">链接 7 天有效且只能使用一次。</p>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Select
                  value={inviteRole}
                  onValueChange={(value) => {
                    if (value === "editor" || value === "viewer") setInviteRole(value)
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="editor">可以共同记账</SelectItem>
                    <SelectItem value="viewer">只能查看</SelectItem>
                  </SelectContent>
                </Select>
                <Button type="button" onClick={handleCreateInvite} disabled={isCreatingInvite}>
                  {isCreatingInvite ? "生成中" : "生成邀请链接"}
                </Button>
              </div>
              {inviteUrl ? (
                <div className="flex gap-2">
                  <Input value={inviteUrl} readOnly aria-label="邀请链接" />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => void navigator.clipboard.writeText(inviteUrl)}
                    aria-label="复制邀请链接"
                  >
                    <Copy />
                  </Button>
                </div>
              ) : null}
              {inviteMessage ? (
                <p className="text-xs text-muted-foreground">{inviteMessage}</p>
              ) : null}
              {data.invites.length ? (
                <div className="divide-y divide-border rounded-md border border-border">
                  {data.invites.slice(0, 5).map((invite) => {
                    const active =
                      !invite.acceptedAt &&
                      !invite.revokedAt &&
                      new Date(invite.expiresAt) > new Date()
                    return (
                      <div key={invite.id} className="flex items-center gap-3 p-3 text-sm">
                        <span className="flex-1">
                          {invite.role === "editor" ? "可记账" : "只读"}邀请 ·{" "}
                          {active
                            ? "等待使用"
                            : invite.acceptedAt
                              ? "已使用"
                              : invite.revokedAt
                                ? "已撤销"
                                : "已过期"}
                        </span>
                        {active ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setRevokingInviteId(invite.id)
                              setInviteMessage("")
                              void revokeInvite({ ledgerId, inviteId: invite.id })
                            }}
                            disabled={isRevokingInvite}
                          >
                            {isRevokingInvite && revokingInviteId === invite.id ? "撤销中" : "撤销"}
                          </Button>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              ) : null}
            </CardContent>
          </Card>
        ) : null}

        {isOwner ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-destructive">危险操作</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                删除账本只会删除成员关系和账本归属，不会删除任何人的原始账单。
              </p>
              <Button type="button" variant="destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2 />
                删除账本
              </Button>
            </CardContent>
          </Card>
        ) : null}

        <AlertDialog
          open={Boolean(memberToRemove)}
          onOpenChange={(open) => !open && setMemberToRemove(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {memberToRemove?.isCurrentUser ? "退出这个账本？" : "移除这位成员？"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {memberToRemove?.isCurrentUser
                  ? "退出后你将无法继续查看账本，共享关系不会删除你的原始账单。"
                  : `移除 ${memberToRemove?.displayName ?? "成员"} 后，对方将无法继续访问这个账本。`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>取消</AlertDialogCancel>
              <AlertDialogAction onClick={handleRemoveMember} disabled={isRemovingMember}>
                {isRemovingMember ? "处理中" : "确认"}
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
    </div>
  )
}
