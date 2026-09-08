import type { Metadata } from "next"

import { LandingPage } from "@/components/landing/landing-page"
import { AGENT_FEATURES, PRODUCT_FAQS, SITE_KEYWORDS } from "@/lib/seo-content"
import { SITE_DESCRIPTION, SITE_LOCALE, SITE_NAME, SITE_TITLE, getSiteUrl } from "@/lib/site-config"

export const metadata: Metadata = {
  alternates: {
    canonical: getSiteUrl(),
  },
  openGraph: {
    type: "website",
    locale: SITE_LOCALE,
    url: getSiteUrl(),
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: getSiteUrl("/opengraph-image"),
        width: 1200,
        height: 630,
        alt: "记了么，可插拔的 AI 生活记录 Agent",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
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
      alternateName: "jile.me",
      description: SITE_DESCRIPTION,
      keywords: SITE_KEYWORDS.join(", "),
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
      featureList: AGENT_FEATURES,
      keywords: SITE_KEYWORDS.join(", "),
      publisher: {
        "@id": `${getSiteUrl()}#organization`,
      },
    },
    {
      "@type": "FAQPage",
      mainEntity: PRODUCT_FAQS.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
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
