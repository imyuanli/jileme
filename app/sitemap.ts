import type { MetadataRoute } from "next"

import { getSiteUrl } from "@/lib/site-config"

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: getSiteUrl(),
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: getSiteUrl("/features"),
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ]
}
