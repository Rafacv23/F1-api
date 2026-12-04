import Features from "@/components/home/Features"
import Hero from "@/components/home/Hero"
import QuickStart from "@/components/home/QuickStart"
import SponsorSection from "@/components/home/SponsorSection"
import UsageStats from "@/components/home/UsageStats"
import { ScrollProgress } from "@/components/ui/scroll-progress"
import { db } from "@/db"
import { races, results } from "@/db/migrations/schema"
import initTranslations from "@/app/i18n"
import { CURRENT_YEAR, GITHUB_REPO, SITE_TITLE } from "@/lib/constants"
import { desc, eq } from "drizzle-orm"

export const revalidate = 600

export default async function Page(props: { params: Promise<{ locale: string }> }) {
  const params = await props.params
  const { t } = await initTranslations(params.locale, ["home"])

  // Last GP of the season in progress with race results.
  const [lastRace] = await db
    .selectDistinct({ round: races.round, raceName: races.raceName })
    .from(races)
    .innerJoin(results, eq(results.raceId, races.raceId))
    .where(eq(races.championshipId, `f1_${CURRENT_YEAR}`))
    .orderBy(desc(races.round))
    .limit(1)

  return (
    <main className="relative flex min-h-screen w-full flex-col items-center overflow-x-clip">
      <ScrollProgress />
      <Hero
        title={SITE_TITLE}
        subtitle={t("subtitle")}
        badge={t("hero.badge")}
        docsLabel={t("hero.docs")}
        githubLabel={t("hero.github")}
        githubUrl={GITHUB_REPO}
        race={
          lastRace
            ? {
                message: t("race.updated", { race: lastRace.raceName }),
                link: `/api/${CURRENT_YEAR}/${lastRace.round}/race`,
                cta: t("race.cta"),
                dismiss: t("race.dismiss"),
              }
            : undefined
        }
      />

      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-20 px-6 pb-24 sm:gap-28">
        <UsageStats locale={params.locale} />
        <Features locale={params.locale} />
        <QuickStart
          title={t("quickstart.title")}
          subtitle={t("quickstart.subtitle")}
          copy={t("quickstart.copy")}
          copied={t("quickstart.copied")}
          endpoint={t("quickstart.endpoint")}
        />
        <SponsorSection locale={params.locale} />
      </div>
    </main>
  )
}
