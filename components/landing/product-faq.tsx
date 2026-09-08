import { LandingSectionHeading } from "@/components/landing/landing-section-heading"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { PRODUCT_FAQS } from "@/lib/seo-content"

export function ProductFaq() {
  return (
    <section aria-labelledby="faq-title" className="flex flex-col gap-10 py-16">
      <LandingSectionHeading
        id="faq-title"
        title="常见问题"
        description="关于记了么、小记 AI 和各种生活记录方式，这里先把常见问题说清楚。"
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {PRODUCT_FAQS.map((item, index) => (
          <Card
            key={item.question}
            variant={index === 0 ? "primary" : "outline"}
            className="[--card-spacing:--spacing(5)]"
          >
            <CardHeader>
              <CardTitle className="text-lg" role="heading" aria-level={3}>
                {item.question}
              </CardTitle>
              <CardDescription className="mt-2 leading-6">{item.answer}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </section>
  )
}
