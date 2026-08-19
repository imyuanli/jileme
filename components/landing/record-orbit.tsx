import type { LucideIcon } from "lucide-react"
import {
  BadgeCheckIcon,
  CalendarClockIcon,
  NotebookPenIcon,
  PlusIcon,
  ReceiptTextIcon,
  StickyNoteIcon,
  TargetIcon,
} from "lucide-react"

import { RecordIcon } from "@/components/landing/record-icon"
import { cn } from "@/lib/utils"

type OrbitNodeProps = {
  className: string
  icon: LucideIcon
}

function OrbitNode({ className, icon: Icon }: OrbitNodeProps) {
  return <RecordIcon className={cn("absolute shadow-xs", className)} icon={Icon} tone="neutral" />
}

export function RecordOrbit({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative min-h-80 w-full overflow-hidden rounded-[2rem] bg-accent/70 ring-1 ring-primary/10 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-700",
        className
      )}
    >
      <svg viewBox="0 0 560 420" className="absolute inset-0 size-full" fill="none">
        <g className="stroke-foreground/20" strokeLinecap="round" strokeWidth="1.5">
          <path d="M112 82C184 94 212 148 280 210" />
          <path d="M448 82C376 94 348 148 280 210" />
          <path d="M66 210C148 188 208 196 280 210" />
          <path d="M494 210C412 188 352 196 280 210" />
          <path d="M118 334C190 318 220 264 280 210" />
          <path d="M442 334C370 318 340 264 280 210" />
        </g>
        <path
          d="M112 82C184 94 212 148 280 210C352 272 370 318 442 334"
          className="stroke-primary/55"
          strokeDasharray="5 10"
          strokeLinecap="round"
          strokeWidth="2"
        />
        <circle cx="112" cy="82" r="4" className="fill-primary" />
        <circle cx="442" cy="334" r="4" className="fill-primary" />
      </svg>

      <RecordIcon
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 shadow-md"
        icon={PlusIcon}
        size="lg"
        tone="brand"
      />

      <OrbitNode className="top-[12%] left-[18%]" icon={ReceiptTextIcon} />
      <OrbitNode className="top-[12%] right-[18%]" icon={NotebookPenIcon} />
      <OrbitNode className="top-[44%] right-[7%]" icon={TargetIcon} />
      <OrbitNode className="right-[19%] bottom-[10%]" icon={BadgeCheckIcon} />
      <OrbitNode className="bottom-[10%] left-[19%]" icon={CalendarClockIcon} />
      <OrbitNode className="top-[44%] left-[7%]" icon={StickyNoteIcon} />
    </div>
  )
}
