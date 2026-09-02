import type { MetadataRoute } from "next"

import { getSiteUrl } from "@/lib/site-config"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api", "/console", "/accounting", "/login", "/invite"],
    },
    sitemap: getSiteUrl("/sitemap.xml"),
  }
}
