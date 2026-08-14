"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { BookOpenText } from "lucide-react"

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
} from "@/components/ui/sidebar"
import { ConsoleQuickRecord } from "@/components/console/console-quick-record"
import { ConsoleUserMenu } from "@/components/console/console-user-menu"
import { CONSOLE_NAVIGATION, RECORD_MODULES } from "@/lib/constants/console"

function isActivePath(pathname: string, href: string) {
  const path = href.split("#")[0]

  return pathname === path || (path !== "/" && pathname.startsWith(`${path}/`))
}

export function ConsoleSidebar() {
  const pathname = usePathname()

  return (
    <Sidebar collapsible="none" className="hidden border-r border-sidebar-border lg:flex">
      <SidebarHeader className="p-4">
        <Link href="/console" className="flex min-w-0 items-center gap-3 px-2 py-1">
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
        <SidebarGroup>
          <SidebarGroupContent>
            <ConsoleQuickRecord />
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>控制台</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {CONSOLE_NAVIGATION.map((item) => {
                const Icon = item.icon
                const isModules = item.href === "/console/modules"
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
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <ConsoleUserMenu />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
