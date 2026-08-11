import { format } from "date-fns"

import { HomeTimeline } from "@/components/workbench/home/home-timeline"

export default function HomePage() {
  return <HomeTimeline todayKey={format(new Date(), "yyyy-MM-dd")} />
}
