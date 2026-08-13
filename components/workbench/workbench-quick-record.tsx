"use client"

import { Plus } from "lucide-react"

import { useAccountingEntry } from "@/components/accounting/accounting-entry-provider"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { QUICK_RECORD_ACTIONS } from "@/lib/constants/workbench"

export function WorkbenchQuickRecord() {
  const { openAccountingEntry } = useAccountingEntry()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button type="button" className="h-10 w-full justify-center gap-2" aria-label="记一下" />
        }
      >
        <Plus data-icon="inline-start" aria-hidden="true" />
        <span>记一下</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="right" align="start" sideOffset={12} className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>快捷记录</DropdownMenuLabel>
          {QUICK_RECORD_ACTIONS.map((action) => {
            const ActionIcon = action.icon

            if (action.action === "openAccountingEntry") {
              return (
                <DropdownMenuItem key={action.name} onClick={openAccountingEntry}>
                  <ActionIcon aria-hidden="true" />
                  <span>{action.name}</span>
                </DropdownMenuItem>
              )
            }

            return (
              <DropdownMenuItem key={action.name} disabled>
                <ActionIcon aria-hidden="true" />
                <span>{action.name}</span>
                <DropdownMenuShortcut>待开放</DropdownMenuShortcut>
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
