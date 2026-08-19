type LandingSectionHeadingProps = {
  description: string
  id: string
  title: string
}

export function LandingSectionHeading({ description, id, title }: LandingSectionHeadingProps) {
  return (
    <div className="grid items-start gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-8">
      <h2
        id={id}
        className="w-fit rounded-lg bg-primary/10 px-3 py-2 text-2xl leading-tight font-semibold tracking-tight text-foreground ring-1 ring-primary/15 sm:text-3xl"
      >
        {title}
      </h2>
      <p className="max-w-xl text-sm leading-6 text-foreground/65 sm:pt-1">{description}</p>
    </div>
  )
}
