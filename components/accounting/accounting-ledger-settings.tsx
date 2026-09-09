"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Copy, Trash2, UserPlus } from "lucide-react"
import useSWR, { mutate as mutateCache } from "swr"
import useSWRMutation from "swr/mutation"

import { AccountingBudget } from "@/components/accounting/accounting-budget"
import { AppPageShell } from "@/components/app/app-page-shell"
import { SettingsCard } from "@/components/app/settings-card"
import { DiceBearAvatar } from "@/components/dice-bear-avatar"
import { Alert, AlertDescription } from "@/components/ui/alert"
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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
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
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteMessage, setInviteMessage] = useState("")
  const [memberToRemove, setMemberToRemove] = useState<AccountingLedgerMember | null>(null)
  const [memberMessage, setMemberMessage] = useState("")
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteMessage, setDeleteMessage] = useState("")
  const currentName = data?.ledger.name.trim() ?? ""
  const nextName = (nameDraft ?? data?.ledger.name ?? "").trim()
  const hasNameChanged = Boolean(data) && nextName !== currentName
  const canRename = hasNameChanged && nextName.length > 0 && nextName.length <= 40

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
    if (!hasNameChanged) return

    if (!canRename) {
      setNameMessage("账本名称需要 1 至 40 个字")
      return
    }
    setNameMessage("")
    await renameLedger({ ledgerId, name: nextName })
  }

  async function handleCopyInvite() {
    if (!data?.invitePath) return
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

  async function handleDelete() {
    setDeleteMessage("")
    await deleteLedger({ ledgerId })
  }

  if (isLoading) {
    return (
      <AppPageShell title="账本设置" backLabel="返回账本">
        <div className="grid gap-6">
          <Skeleton className="h-48" />
          <Skeleton className="h-96" />
          <Skeleton className="h-64" />
        </div>
      </AppPageShell>
    )
  }

  if (error || !data) {
    return (
      <AppPageShell title="账本设置" backLabel="返回账本">
        <Alert variant="destructive">
          <AlertDescription>{error?.message ?? "读取账本设置失败"}</AlertDescription>
        </Alert>
      </AppPageShell>
    )
  }

  const inviteUrl = data.invitePath
    ? typeof window === "undefined"
      ? data.invitePath
      : new URL(data.invitePath, window.location.origin).toString()
    : ""

  return (
    <div>
      <AppPageShell
        title="账本设置"
        backLabel="返回账本"
        breadcrumbLabelOverrides={{ ledgerId: data.ledger.name }}
      >
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
          <SettingsCard
            title="账本名称"
            description="成员看到的账本名称会同步更新。"
            footerDescription="账本名称最多 40 个字。"
            footerAction={
              <Button type="button" onClick={handleRename} disabled={!canRename || isRenaming}>
                {isRenaming ? <Spinner data-icon="inline-start" /> : null}
                {isRenaming ? "保存中" : "保存"}
              </Button>
            }
          >
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="settings-ledger-name" className="sr-only">
                  账本名称
                </FieldLabel>
                <Input
                  id="settings-ledger-name"
                  value={nameDraft ?? data.ledger.name}
                  onChange={(event) => setNameDraft(event.target.value)}
                  maxLength={40}
                  disabled={isRenaming}
                />
                {nameMessage ? <FieldDescription>{nameMessage}</FieldDescription> : null}
              </Field>
            </FieldGroup>
          </SettingsCard>

          <SettingsCard
            title="共同记账"
            description="邀请好友加入后，可以一起记录和管理账单。"
            footerAction={
              <Button
                type="button"
                onClick={() => {
                  setInviteMessage("")
                  setInviteOpen(true)
                }}
              >
                <UserPlus data-icon="inline-start" />
                邀请好友
              </Button>
            }
          >
            <ItemGroup>
              {data.members.map((member) => (
                <Item key={member.userId} variant="outline" size="sm">
                  <ItemMedia>
                    <DiceBearAvatar seed={member.displayName} />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>
                      {member.displayName}
                      {member.isCurrentUser ? "（我）" : ""}
                    </ItemTitle>
                    <ItemDescription>
                      {member.role === "owner" ? "创建人" : "共同编辑者"}
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <Badge variant={member.role === "owner" ? "default" : "outline"}>
                      {member.role === "owner" ? "创建人" : "共同编辑者"}
                    </Badge>
                    {member.role === "editor" ? (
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
                    ) : null}
                  </ItemActions>
                </Item>
              ))}
            </ItemGroup>
            {memberMessage ? <FieldError>{memberMessage}</FieldError> : null}
          </SettingsCard>

          <AccountingBudget budget={data.budget} ledgerId={ledgerId} onChanged={mutate} />

          <SettingsCard
            title="危险操作"
            description="删除账本不会删除原始账单，但账本、成员和归属关系无法恢复。"
            footerDescription="此操作无法撤销。"
            footerAction={
              <Button type="button" variant="destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2 data-icon="inline-start" />
                删除账本
              </Button>
            }
          />
        </div>
      </AppPageShell>

      <Dialog
        open={inviteOpen}
        onOpenChange={(open) => {
          setInviteOpen(open)
          setInviteMessage("")
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>邀请好友</DialogTitle>
            <DialogDescription>分享下面的链接，好友加入后即可共同记账。</DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="ledger-invite-link">邀请链接</FieldLabel>
              <Input
                id="ledger-invite-link"
                value={inviteUrl}
                readOnly
                onFocus={(event) => event.currentTarget.select()}
              />
              {inviteMessage ? (
                <FieldDescription aria-live="polite">{inviteMessage}</FieldDescription>
              ) : null}
            </Field>
          </FieldGroup>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>取消</DialogClose>
            <Button type="button" onClick={handleCopyInvite}>
              <Copy data-icon="inline-start" />
              复制邀请链接
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
