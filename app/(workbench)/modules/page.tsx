import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { RECORD_MODULES } from "@/lib/constants/workbench"
import { cn } from "@/lib/utils"

export default function ModulesPage() {
  return (
    <div className="flex w-full flex-col gap-5">
      <header className="flex items-end justify-between gap-4 px-1 pt-1">
        <div className="flex flex-col gap-0.5">
          <p className="text-xs text-muted-foreground">全部记录</p>
          <h1 className="text-2xl font-semibold">模块</h1>
        </div>
        <Badge variant="secondary">{RECORD_MODULES.length} 个记录空间</Badge>
      </header>

      <section
        aria-label="记录模块"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4"
      >
        {RECORD_MODULES.map((module) => {
          const Icon = module.icon
          const content = (
            <Card
              size="sm"
              className={cn(
                "min-h-36 justify-between shadow-none transition-colors",
                module.active ? "hover:bg-muted/30" : "opacity-70"
              )}
            >
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-foreground">
                    <Icon aria-hidden="true" />
                  </span>
                  <Badge variant={module.active ? "default" : "outline"}>{module.status}</Badge>
                </div>
                <CardTitle className="mt-3 text-base">{module.name}</CardTitle>
                <CardDescription className="line-clamp-2 min-h-10 text-xs leading-5">
                  {module.summary}
                </CardDescription>
              </CardHeader>
            </Card>
          )

          return module.active ? (
            <Link
              key={module.name}
              href={module.href}
              className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {content}
            </Link>
          ) : (
            <div key={module.name}>{content}</div>
          )
        })}
      </section>
    </div>
  )
}
