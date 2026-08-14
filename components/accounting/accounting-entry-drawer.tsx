"use client"

import { AccountingForm } from "@/components/accounting/accounting-form"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { useIsMobile } from "@/hooks/use-mobile"
import type { CreateAccountingTransactionInput } from "@/lib/api/accounting"

type AccountingEntryDrawerProps = {
  open: boolean
  formSessionId: number
  onOpenChange: (open: boolean) => void
  onSubmit: (input: CreateAccountingTransactionInput) => Promise<void>
  onSuccess?: () => void
}

const TITLE = "记一笔"
const DESCRIPTION = "新增一条收入或支出记录"

export function AccountingEntryDrawer({
  open,
  formSessionId,
  onOpenChange,
  onSubmit,
  onSuccess,
}: AccountingEntryDrawerProps) {
  const isMobile = useIsMobile()

  function handleSuccess() {
    onOpenChange(false)
    onSuccess?.()
  }

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
        <DrawerContent className="mx-auto max-w-xl [--drawer-height:calc(100dvh-1rem)]">
          <DrawerHeader className="border-b border-border p-4 text-left">
            <DrawerTitle>{TITLE}</DrawerTitle>
            <DrawerDescription>{DESCRIPTION}</DrawerDescription>
          </DrawerHeader>
          <AccountingForm key={formSessionId} onSubmit={onSubmit} onSuccess={handleSuccess} />
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{TITLE}</DialogTitle>
          <DialogDescription>{DESCRIPTION}</DialogDescription>
        </DialogHeader>
        <AccountingForm key={formSessionId} onSubmit={onSubmit} onSuccess={handleSuccess} />
      </DialogContent>
    </Dialog>
  )
}
