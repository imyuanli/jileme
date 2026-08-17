import { CircleAlertIcon } from "lucide-react"
import type { ComponentType } from "react"

import { AccountingHomeBlock } from "@/components/accounting/accounting-home-block"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import type { HomeBlock, HomeModuleErrorBlock } from "@/lib/api/home"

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

const HOME_BLOCK_RENDERERS = {
  "accounting-summary": AccountingHomeBlock,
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
  }
}
