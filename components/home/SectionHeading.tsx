export default function SectionHeading({
  id,
  title,
  subtitle,
}: {
  id: string
  title: string
  subtitle: string
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h2
        id={id}
        className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl"
      >
        {title}
      </h2>
      <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
        {subtitle}
      </p>
    </div>
  )
}
