"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronsUpDown, LogOut, UserRound, UserRoundX } from "lucide-react"
import useSWRMutation from "swr/mutation"

import { DiceBearAvatar } from "@/components/dice-bear-avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarMenuButton, SidebarMenuSkeleton, useSidebar } from "@/components/ui/sidebar"
import { Spinner } from "@/components/ui/spinner"
import { useUser } from "@/hooks/use-user"
import { fetcher, RequestError } from "@/lib/request"

export function ConsoleUserMenu() {
  const router = useRouter()
  const { isMobile } = useSidebar()
  const { user, error, isLoading, clearUser } = useUser()
  const [logoutError, setLogoutError] = useState("")
  const { trigger: logout, isMutating: isLoggingOut } = useSWRMutation<
    null,
    RequestError,
    string,
    undefined
  >("/api/auth/logout", fetcher.post, {
    throwOnError: false,
    onSuccess: async () => {
      await clearUser()
      router.replace("/login")
      router.refresh()
    },
    onError: () => setLogoutError("退出失败，请稍后再试"),
  })

  async function handleLogout() {
    if (isLoggingOut) return
    setLogoutError("")
    await logout()
  }

  if (isLoading) {
    return <SidebarMenuSkeleton showIcon className="h-12" />
  }

  if (!user) {
    return (
      <SidebarMenuButton size="lg" disabled tooltip={error?.message ?? "用户信息不可用"}>
        <UserRoundX aria-hidden="true" />
        <span>用户信息不可用</span>
      </SidebarMenuButton>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<SidebarMenuButton size="lg" aria-label="打开用户菜单" />}>
        <DiceBearAvatar seed={user.email} className="size-6" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate font-medium">我的</span>
          <span className="truncate text-xs text-muted-foreground">{user.email}</span>
        </span>
        <ChevronsUpDown className="ml-auto" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        side={isMobile ? "top" : "right"}
        sideOffset={8}
        className="min-w-64"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <span className="flex min-w-0 flex-col gap-1">
              <span className="truncate text-sm font-medium text-foreground">我的账号</span>
              <span className="truncate font-normal">{user.email}</span>
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem render={<Link href="/console/me" />}>
            <UserRound aria-hidden="true" />
            <span>账号设置</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => void handleLogout()} disabled={isLoggingOut}>
            {isLoggingOut ? <Spinner /> : <LogOut aria-hidden="true" />}
            <span>{isLoggingOut ? "正在退出" : "退出登录"}</span>
          </DropdownMenuItem>
          {logoutError ? <DropdownMenuLabel>{logoutError}</DropdownMenuLabel> : null}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
