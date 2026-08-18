"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { BookOpenText, ChevronLeft, Plus, ReceiptText } from "lucide-react"

import { useAccountingEntry } from "@/components/accounting/accounting-entry-provider"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar"
import { ACCOUNTING_NAVIGATION } from "@/lib/constants/accounting-navigation"

function isActivePath(pathname: string, href: string) {
  return href === "/accounting" ? pathname === href : pathname.startsWith(href)
}

export function AccountingSidebar() {
  const pathname = usePathname()
  const { openAccountingEntry } = useAccountingEntry()

  return (
    <Sidebar collapsible="none" className="hidden border-r border-sidebar-border lg:flex">
      <SidebarHeader className="p-4">
        <Link href="/accounting" className="flex min-w-0 items-center gap-3 px-2 py-1">
          <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <ReceiptText aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">记账</span>
            <span className="block truncate text-xs text-muted-foreground">明细、账本和共同记录</span>
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton render={<Link href="/console" />}>
                  <ChevronLeft aria-hidden="true" />
                  <span>返回控制台</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton render={<Link href="/console/modules" />}>
                  <BookOpenText aria-hidden="true" />
                  <span>模块总览</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton type="button" onClick={() => openAccountingEntry()}>
                  <Plus aria-hidden="true" />
                  <span>快速记账</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel>记账</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {ACCOUNTING_NAVIGATION.map((item) => {
                const Icon = item.icon

                return (
                  <SidebarMenuItem key={item.label}>
                    <SidebarMenuButton
                      render={<Link href={item.href} />}
                      isActive={isActivePath(pathname, item.href)}
                    >
                      <Icon aria-hidden="true" />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}
