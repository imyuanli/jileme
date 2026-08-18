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
import type { CreateAccountingTransactionRequest } from "@/types/accounting"

type AccountingEntryDrawerProps = {
  open: boolean
  formSessionId: number
  initialLedgerIds: string[]
  onOpenChange: (open: boolean) => void
  onSubmit: (input: CreateAccountingTransactionRequest) => Promise<void>
  onSuccess?: () => void
}

const TITLE = "记一笔"
const DESCRIPTION = "新增一条收入或支出记录"

export function AccountingEntryDrawer({
  open,
  formSessionId,
  initialLedgerIds,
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
        <DrawerContent className="[--drawer-content-max-height:calc(100dvh-1rem)]">
          <DrawerHeader>
            <DrawerTitle>{TITLE}</DrawerTitle>
            <DrawerDescription>{DESCRIPTION}</DrawerDescription>
          </DrawerHeader>
          <div className="min-h-0 overflow-y-auto overscroll-contain p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <AccountingForm
              key={formSessionId}
              initialLedgerIds={initialLedgerIds}
              onSubmit={onSubmit}
              onSuccess={handleSuccess}
            />
          </div>
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{TITLE}</DialogTitle>
          <DialogDescription>{DESCRIPTION}</DialogDescription>
        </DialogHeader>
        <AccountingForm
          key={formSessionId}
          initialLedgerIds={initialLedgerIds}
          onSubmit={onSubmit}
          onSuccess={handleSuccess}
        />
      </DialogContent>
    </Dialog>
  )
}
