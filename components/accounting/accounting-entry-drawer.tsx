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
import type { CreateAccountingTransactionInput } from "@/lib/api/accounting"

type AccountingEntryDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (input: CreateAccountingTransactionInput) => Promise<void>
  onSuccess?: () => void
  title?: string
}

export function AccountingEntryDrawer({
  open,
  onOpenChange,
  onSubmit,
  onSuccess,
  title = "记一笔",
}: AccountingEntryDrawerProps) {
  function handleSuccess() {
    onOpenChange(false)
    onSuccess?.()
  }

  return (
    <>
      <div className="md:hidden">
        <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
          <DrawerContent className="mx-auto max-w-xl [--drawer-height:calc(100dvh-1rem)]">
            <DrawerHeader className="border-b border-border p-4 text-left">
              <DrawerTitle className="text-lg">{title}</DrawerTitle>
              <DrawerDescription className="sr-only">新增一条收入或支出记录</DrawerDescription>
            </DrawerHeader>
            <AccountingForm onSubmit={onSubmit} onSuccess={handleSuccess} />
          </DrawerContent>
        </Drawer>
      </div>

      <div className="hidden md:block">
        <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogContent className="flex max-h-[calc(100dvh-4rem)] max-w-xl grid-rows-none flex-col gap-0 overflow-hidden p-0">
            <DialogHeader className="border-b border-border px-6 py-5 text-center">
              <DialogTitle className="text-lg">{title}</DialogTitle>
              <DialogDescription className="sr-only">新增一条收入或支出记录</DialogDescription>
            </DialogHeader>
            <AccountingForm onSubmit={onSubmit} onSuccess={handleSuccess} />
          </DialogContent>
        </Dialog>
      </div>
    </>
  )
}
