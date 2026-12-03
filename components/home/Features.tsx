import initTranslations from "@/app/i18n"
import { Card, CardContent } from "@/components/ui/card"
import {
  CalendarClock,
  Code2,
  History,
  Zap,
  type LucideIcon,
} from "lucide-react"
import Reveal from "./Reveal"
import SectionHeading from "./SectionHeading"

const FEATURES: { id: string; icon: LucideIcon }[] = [
  { id: "free", icon: Code2 },
  { id: "fast", icon: Zap },
  { id: "history", icon: History },
  { id: "weekend", icon: CalendarClock },
]

export default async function Features({ locale }: { locale: string }) {
  const { t } = await initTranslations(locale, ["home"])

  return (
    <section aria-labelledby="features-title" className="w-full">
      <Reveal>
        <SectionHeading
          id="features-title"
          title={t("features.title")}
          subtitle={t("features.subtitle")}
        />
      </Reveal>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {FEATURES.map(({ id, icon: Icon }, index) => (
          <Reveal key={id} delay={index * 0.07}>
            <Card className="h-full border-slate-200/80 bg-white/60 shadow-sm transition hover:-translate-y-0.5 hover:border-f1/40 hover:shadow-md dark:border-slate-800 dark:bg-slate-950/50">
              <CardContent className="flex h-full gap-4 p-6">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-f1/10 text-f1">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <h3 className="font-semibold text-slate-950 dark:text-white">
                    {t(`features.items.${id}.title`)}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {t(`features.items.${id}.description`)}
                  </p>
                </div>
              </CardContent>
            </Card>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
