import type { LucideIcon } from "lucide-react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const recordIconVariants = cva(
  "inline-flex shrink-0 items-center justify-center ring-1 [&>svg]:shrink-0",
  {
    variants: {
      tone: {
        neutral: "bg-background text-foreground ring-foreground/15",
        brand: "bg-primary/12 text-primary ring-primary/20",
        "on-brand": "bg-foreground/10 text-foreground ring-foreground/20",
        inverse:
          "bg-secondary-foreground/10 text-secondary-foreground ring-secondary-foreground/20",
      },
      size: {
        sm: "size-9 rounded-lg [&>svg]:size-4",
        md: "size-12 rounded-xl [&>svg]:size-5",
        lg: "size-16 rounded-2xl [&>svg]:size-7",
      },
    },
    defaultVariants: {
      tone: "neutral",
      size: "md",
    },
  }
)

type RecordIconProps = VariantProps<typeof recordIconVariants> & {
  className?: string
  icon: LucideIcon
}

export function RecordIcon({ className, icon: Icon, size, tone }: RecordIconProps) {
  return (
    <span aria-hidden="true" className={cn(recordIconVariants({ size, tone }), className)}>
      <Icon strokeWidth={1.8} />
    </span>
  )
}
