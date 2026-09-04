import Link from "next/link"
import { CheckCircle2Icon, CircleAlertIcon } from "lucide-react"
import type { ComponentType } from "react"

import { AccountingHomeBlock } from "@/components/accounting/accounting-home-block"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { CHECKIN_UNIT_LABELS } from "@/types/checkins"
import type { HabitHomeBlock, HomeBlock, HomeModuleErrorBlock } from "@/types/home"

type HomeBlockRendererMap = {
  [Kind in HomeBlock["kind"]]: ComponentType<{
    block: Extract<HomeBlock, { kind: Kind }>
  }>
}

function ModuleErrorBlock({ block }: { block: HomeModuleErrorBlock }) {
  return (
    <Item variant="muted" role="status">
      <ItemMedia variant="icon">
        <CircleAlertIcon aria-hidden="true" />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>{block.label}</ItemTitle>
        <ItemDescription>{block.message}</ItemDescription>
      </ItemContent>
    </Item>
  )
}

function HabitHomeBlockRenderer({ block }: { block: HabitHomeBlock }) {
  return (
    <Link href="/console/modules" className="block rounded-2xl border bg-card p-4">
      <div className="flex items-center gap-3">
        <CheckCircle2Icon className="size-5 text-primary" aria-hidden="true" />
        <span className="font-medium">今日打卡</span>
        <span className="ml-auto text-sm text-muted-foreground">查看全部</span>
      </div>
      <div className="mt-3 space-y-2">
        {block.items.slice(0, 3).map((item) => (
          <div key={item.id} className="flex items-center justify-between text-sm">
            <span>{item.name}</span>
            <span className="text-muted-foreground">
              {item.goalRule === "at_least"
                ? `${item.periodValue}/${item.targetValue} ${CHECKIN_UNIT_LABELS[item.unitCode]}`
                : `${item.periodValue} ${CHECKIN_UNIT_LABELS[item.unitCode]}`}
            </span>
          </div>
        ))}
      </div>
    </Link>
  )
}

const HOME_BLOCK_RENDERERS = {
  "accounting-summary": AccountingHomeBlock,
  "habit-summary": HabitHomeBlockRenderer,
  "module-error": ModuleErrorBlock,
} satisfies HomeBlockRendererMap

export function HomeBlockRenderer({ block }: { block: HomeBlock }) {
  switch (block.kind) {
    case "accounting-summary": {
      const Renderer = HOME_BLOCK_RENDERERS["accounting-summary"]
      return <Renderer block={block} />
    }
    case "module-error": {
      const Renderer = HOME_BLOCK_RENDERERS["module-error"]
      return <Renderer block={block} />
    }
    case "habit-summary": {
      const Renderer = HOME_BLOCK_RENDERERS["habit-summary"]
      return <Renderer block={block} />
    }
  }
}
