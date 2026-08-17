"use client"

import Link from "next/link"
import { PlusIcon } from "lucide-react"
import { useState } from "react"

import { useAccountingEntry } from "@/components/accounting/accounting-entry-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { QUICK_RECORD_ACTIONS } from "@/lib/constants/console"

export function ConsoleMobileRecord() {
  const [open, setOpen] = useState(false)
  const { openAccountingEntry } = useAccountingEntry()

  function openAccounting() {
    setOpen(false)
    openAccountingEntry()
  }

  return (
    <Drawer open={open} onOpenChange={setOpen} showSwipeHandle>
      <DrawerTrigger render={<Button type="button" size="icon" />}>
        <PlusIcon />
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>记一下</DrawerTitle>
          <DrawerDescription>选择这次想记录的内容</DrawerDescription>
        </DrawerHeader>
        <ItemGroup className="grid grid-cols-2 gap-3 p-4">
          {QUICK_RECORD_ACTIONS.map((action) => {
            const ActionIcon = action.icon
            const content = (
              <>
                <ItemMedia variant="icon">
                  <ActionIcon aria-hidden="true" />
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>{action.name}</ItemTitle>
                </ItemContent>
                {!action.active ? (
                  <ItemActions>
                    <Badge variant="outline">待开放</Badge>
                  </ItemActions>
                ) : null}
              </>
            )

            if (action.action === "openAccountingEntry") {
              return (
                <Item
                  key={action.name}
                  variant="outline"
                  render={<button type="button" />}
                  onClick={openAccounting}
                >
                  {content}
                </Item>
              )
            }

            if (action.active) {
              return (
                <Item
                  key={action.name}
                  variant="outline"
                  render={<Link href={action.href} />}
                  onClick={() => setOpen(false)}
                >
                  {content}
                </Item>
              )
            }

            return (
              <Item
                key={action.name}
                variant="outline"
                render={<button type="button" disabled />}
                className="disabled:pointer-events-none disabled:opacity-50"
              >
                {content}
              </Item>
            )
          })}
        </ItemGroup>
      </DrawerContent>
    </Drawer>
  )
}
