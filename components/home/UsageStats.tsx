import initTranslations from "@/app/i18n"
import { Card, CardContent } from "@/components/ui/card"
import { usageStats } from "@/lib/usage"
import {
  formatUsageMonth,
  formatUsageNumber,
  type UsageStatKey,
} from "@/lib/usage-shared"
import { Activity, Database, Globe2, Users, type LucideIcon } from "lucide-react"
import Reveal from "./Reveal"
import SectionHeading from "./SectionHeading"

const STATS: { key: UsageStatKey; icon: LucideIcon }[] = [
  { key: "requestsPerMonth", icon: Activity },
  { key: "rowsReadPerDay", icon: Database },
  { key: "activeDevelopers", icon: Users },
  { key: "countries", icon: Globe2 },
]

export default async function UsageStats({ locale }: { locale: string }) {
  const { t } = await initTranslations(locale, ["home"])
  const month = formatUsageMonth(usageStats.updatedAt, locale)

  return (
    <section aria-labelledby="usage-title" className="w-full">
      <Reveal>
        <SectionHeading
          id="usage-title"
          title={t("stats.title")}
          subtitle={t("stats.subtitle")}
        />
      </Reveal>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STATS.map(({ key, icon: Icon }, index) => (
          <Reveal key={key} delay={index * 0.07}>
            <Card className="h-full border-slate-200/80 bg-white/70 shadow-xs backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-f1/40 hover:shadow-md dark:border-slate-800 dark:bg-slate-950/60">
              <CardContent className="flex h-full flex-col p-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    {t(`stats.${key}`)}
                  </span>
                  <span className="rounded-lg bg-f1/10 p-2 text-f1">
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                </div>
                <p className="mt-4 text-3xl font-bold tracking-tight text-slate-950 tabular-nums dark:text-white sm:text-4xl">
                  {formatUsageNumber(usageStats[key], locale)}
                </p>
              </CardContent>
            </Card>
          </Reveal>
        ))}
      </div>

      <Reveal delay={0.2}>
        <p className="mt-4 text-center text-xs font-medium uppercase tracking-widest text-slate-400 dark:text-slate-500">
          {t("stats.period", { date: month })}
        </p>
      </Reveal>
    </section>
  )
}
