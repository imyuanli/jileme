import type { Metadata } from "next"

import { LandingPage } from "@/components/landing/landing-page"
import { SITE_DESCRIPTION, SITE_LOCALE, SITE_NAME, getSiteUrl } from "@/lib/site-config"

export const metadata: Metadata = {
  alternates: {
    canonical: getSiteUrl(),
  },
  openGraph: {
    type: "website",
    locale: SITE_LOCALE,
    url: getSiteUrl(),
    siteName: SITE_NAME,
    title: "记了么｜把生活一件件记下来",
    description: SITE_DESCRIPTION,
    images: [
      {
        url: getSiteUrl("/opengraph-image"),
        width: 1200,
        height: 630,
        alt: "记了么，把生活一件件记下来",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "记了么｜把生活一件件记下来",
    description: SITE_DESCRIPTION,
    images: [getSiteUrl("/opengraph-image")],
  },
}

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${getSiteUrl()}#website`,
      url: getSiteUrl(),
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      inLanguage: "zh-CN",
      publisher: {
        "@id": `${getSiteUrl()}#organization`,
      },
    },
    {
      "@type": "Organization",
      "@id": `${getSiteUrl()}#organization`,
      name: SITE_NAME,
      url: getSiteUrl(),
      logo: getSiteUrl("/logo.svg"),
    },
    {
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      url: getSiteUrl(),
      description: SITE_DESCRIPTION,
      applicationCategory: "LifestyleApplication",
      operatingSystem: "Web",
      publisher: {
        "@id": `${getSiteUrl()}#organization`,
      },
    },
  ],
}

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <LandingPage />
    </>
  )
}
