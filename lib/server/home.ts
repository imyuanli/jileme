import type { SupabaseClient } from "@supabase/supabase-js"

import type { HomeBlock, HomeDayData, HomeModuleId, HomeSlot } from "@/types/home"
import { getAccountingHomeBlocks } from "@/lib/server/accounting-home"
import { listCheckins } from "@/lib/server/checkins"

type HomeProviderContext = {
  supabase: SupabaseClient
  userId: string
  dateKey: string
}

export type HomeModuleProvider = {
  moduleId: HomeModuleId
  label: string
  errorSlot: HomeSlot
  order: number
  load: (context: HomeProviderContext) => Promise<HomeBlock[]>
}

const HOME_MODULE_PROVIDERS: HomeModuleProvider[] = [
  {
    moduleId: "accounting",
    label: "记账",
    errorSlot: "records",
    order: 100,
    load: ({ supabase, userId, dateKey }) => getAccountingHomeBlocks(supabase, userId, dateKey),
  },
  {
    moduleId: "habit",
    label: "打卡",
    errorSlot: "focus",
    order: 80,
    load: async ({ supabase, userId, dateKey }) => {
      const overview = await listCheckins(supabase, userId, dateKey)
      if (overview.items.length === 0) return []
      return [
        {
          id: `habit-${dateKey}`,
          moduleId: "habit",
          kind: "habit-summary",
          slot: "focus",
          order: 80,
          items: overview.items.map((item) => ({
            id: item.id,
            name: item.name,
            periodValue: item.periodValue,
            targetValue: item.targetValue,
            unitCode: item.unitCode,
            goalRule: item.goalRule,
            periodState: item.periodState,
            cycleKind: item.cycleKind,
            stepValue: item.stepValue,
            thresholdValue: item.thresholdValue,
          })),
        },
      ]
    },
  },
]

const slotOrder: Record<HomeSlot, number> = {
  focus: 0,
  records: 1,
}

function sortBlocks(first: HomeBlock, second: HomeBlock) {
  return slotOrder[first.slot] - slotOrder[second.slot] || first.order - second.order
}

export async function getHomeDay(
  supabase: SupabaseClient,
  userId: string,
  dateKey: string
): Promise<HomeDayData> {
  const results = await Promise.allSettled(
    HOME_MODULE_PROVIDERS.map((provider) => provider.load({ supabase, userId, dateKey }))
  )

  const blocks = results.flatMap<HomeBlock>((result, index) => {
    if (result.status === "fulfilled") return result.value

    const provider = HOME_MODULE_PROVIDERS[index]
    return [
      {
        id: `${provider.moduleId}-error-${dateKey}`,
        moduleId: provider.moduleId,
        kind: "module-error",
        slot: provider.errorSlot,
        order: provider.order,
        label: provider.label,
        message: "暂时无法读取，请稍后再试",
      },
    ]
  })

  return {
    dateKey,
    blocks: blocks.sort(sortBlocks),
  }
}
