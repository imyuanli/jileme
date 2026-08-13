"use client"

import Link from "next/link"
import { BookOpenText, ChevronLeft } from "lucide-react"

import { useAccountingEntry } from "@/components/accounting/accounting-entry-provider"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarSeparator,
} from "@/components/ui/sidebar"
import { WorkbenchQuickRecord } from "@/components/workbench/workbench-quick-record"
import { WorkbenchUserMenu } from "@/components/workbench/workbench-user-menu"
import {
  ACCOUNTING_NAVIGATION,
  RECORD_MODULES,
  WORKBENCH_NAVIGATION,
} from "@/lib/constants/workbench"

type WorkbenchSidebarProps = {
  pathname: string
  isAccounting: boolean
}

function isActivePath(pathname: string, href: string) {
  const path = href.split("#")[0]

  return pathname === path || (path !== "/" && pathname.startsWith(`${path}/`))
}

export function WorkbenchSidebar({ pathname, isAccounting }: WorkbenchSidebarProps) {
  const { openAccountingEntry } = useAccountingEntry()

  return (
    <Sidebar collapsible="none" className="hidden border-r border-sidebar-border lg:flex">
      <SidebarHeader className="p-4">
        <Link href="/home" className="flex min-w-0 items-center gap-3 px-2 py-1">
          <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <BookOpenText aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">jileme</span>
            <span className="block truncate text-xs text-muted-foreground">生活记录控制台</span>
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {isAccounting ? (
          <>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton render={<Link href="/home" />}>
                      <ChevronLeft aria-hidden="true" />
                      <span>返回工作台</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton render={<Link href="/modules" />}>
                      <span>模块总览</span>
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
                    const active = item.href === "/accounting" && pathname === "/accounting"

                    if (!item.active) {
                      return (
                        <SidebarMenuItem key={item.label}>
                          <SidebarMenuButton aria-disabled className="opacity-45">
                            <Icon aria-hidden="true" />
                            <span>{item.label}</span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      )
                    }

                    if (item.action === "openAccountingEntry") {
                      return (
                        <SidebarMenuItem key={item.label}>
                          <SidebarMenuButton type="button" onClick={openAccountingEntry}>
                            <Icon aria-hidden="true" />
                            <span>{item.label}</span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      )
                    }

                    return (
                      <SidebarMenuItem key={item.label}>
                        <SidebarMenuButton render={<Link href={item.href} />} isActive={active}>
                          <Icon aria-hidden="true" />
                          <span>{item.label}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        ) : (
          <>
            <SidebarGroup>
              <SidebarGroupContent>
                <WorkbenchQuickRecord />
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel>工作台</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {WORKBENCH_NAVIGATION.map((item) => {
                    const Icon = item.icon
                    const isModules = item.href === "/modules"
                    const active = isActivePath(pathname, item.href)

                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton render={<Link href={item.href} />} isActive={active}>
                          <Icon aria-hidden="true" />
                          <span>{item.label}</span>
                        </SidebarMenuButton>
                        {isModules ? (
                          <SidebarMenuSub>
                            {RECORD_MODULES.map((module) => {
                              const ModuleIcon = module.icon
                              const moduleActive = isActivePath(pathname, module.href)

                              return (
                                <SidebarMenuSubItem key={module.name}>
                                  {module.active ? (
                                    <SidebarMenuSubButton
                                      render={<Link href={module.href} />}
                                      isActive={moduleActive}
                                    >
                                      <ModuleIcon aria-hidden="true" />
                                      <span>{module.name}</span>
                                    </SidebarMenuSubButton>
                                  ) : (
                                    <SidebarMenuSubButton aria-disabled className="opacity-45">
                                      <ModuleIcon aria-hidden="true" />
                                      <span>{module.name}</span>
                                    </SidebarMenuSubButton>
                                  )}
                                </SidebarMenuSubItem>
                              )
                            })}
                          </SidebarMenuSub>
                        ) : null}
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <WorkbenchUserMenu />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
