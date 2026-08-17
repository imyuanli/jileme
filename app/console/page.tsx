import { format } from "date-fns"

import { HomeDashboard } from "@/components/console/home/home-dashboard"

export default function HomePage() {
  return <HomeDashboard todayKey={format(new Date(), "yyyy-MM-dd")} />
}
