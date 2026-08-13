import type { LucideIcon } from "lucide-react"
import {
  BookOpenText,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Heart,
  StickyNote,
} from "lucide-react"

import type { TimelineEntryKind } from "@/lib/api/timeline"

type TimelineKindStyle = {
  icon: LucideIcon
  className: string
  iconClassName: string
}

export const TIMELINE_KIND_CONFIG = {
  accounting: {
    icon: CircleDollarSign,
    className: "border-l-chart-4 bg-chart-4/10",
    iconClassName: "bg-chart-4/15 text-chart-4",
  },
  habit: {
    icon: CheckCircle2,
    className: "border-l-accent bg-accent/10",
    iconClassName: "bg-accent/15 text-accent",
  },
  journal: {
    icon: BookOpenText,
    className: "border-l-primary bg-primary/10",
    iconClassName: "bg-primary/15 text-primary",
  },
  mood: {
    icon: Heart,
    className: "border-l-chart-5 bg-chart-5/10",
    iconClassName: "bg-chart-5/15 text-chart-5",
  },
  note: {
    icon: StickyNote,
    className: "border-l-muted-foreground bg-muted",
    iconClassName: "bg-background text-muted-foreground",
  },
  schedule: {
    icon: CalendarDays,
    className: "border-l-secondary bg-secondary/20",
    iconClassName: "bg-secondary text-secondary-foreground",
  },
} satisfies Record<TimelineEntryKind, TimelineKindStyle>

export type TimelineKind = keyof typeof TIMELINE_KIND_CONFIG
