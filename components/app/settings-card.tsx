import type { ReactNode } from "react"

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

type SettingsCardProps = {
  title: ReactNode
  description?: ReactNode
  headerAction?: ReactNode
  children?: ReactNode
  footerDescription?: ReactNode
  footerAction?: ReactNode
}

export function SettingsCard({
  title,
  description,
  headerAction,
  children,
  footerDescription,
  footerAction,
}: SettingsCardProps) {
  const hasContent = children != null
  const hasFooter = footerDescription != null || footerAction != null

  return (
    <Card className="gap-0 p-0">
      <CardHeader className={cn("p-5", hasContent && "pb-0")}>
        <CardTitle>{title}</CardTitle>
        {description != null ? <CardDescription>{description}</CardDescription> : null}
        {headerAction != null ? <CardAction>{headerAction}</CardAction> : null}
      </CardHeader>

      {hasContent ? <CardContent className="p-5">{children}</CardContent> : null}

      {hasFooter ? (
        <>
          <Separator />
          <CardFooter
            className={cn(
              "gap-4 px-5 py-3",
              footerDescription != null ? "justify-between" : "justify-end"
            )}
          >
            {footerDescription != null ? (
              <CardDescription className="min-w-0 flex-1">{footerDescription}</CardDescription>
            ) : null}
            {footerAction != null ? (
              <div className="flex shrink-0 items-center gap-2">{footerAction}</div>
            ) : null}
          </CardFooter>
        </>
      ) : null}
    </Card>
  )
}
