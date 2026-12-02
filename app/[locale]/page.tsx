import Announcer from "@/components/home/Announcer"
import HomeBanner from "@/components/home/HomeBanner"
import { db } from "@/db"
import { races, results } from "@/db/migrations/schema"
import { CURRENT_YEAR } from "@/lib/constants"
import { desc, eq } from "drizzle-orm"

export const revalidate = 600

export default async function Page({ params }: { params: { locale: string } }) {
  // Last GP of the season in progress with race results.
  const [lastRace] = await db
    .selectDistinct({ round: races.round, raceName: races.raceName })
    .from(races)
    .innerJoin(results, eq(results.raceId, races.raceId))
    .where(eq(races.championshipId, `f1_${CURRENT_YEAR}`))
    .orderBy(desc(races.round))
    .limit(1)

  return (
    <main className="max-w-3xl mx-auto p-6 h-screen flex flex-col justify-center items-center">
      <HomeBanner locale={params.locale} />
      {lastRace && (
        <Announcer
          announce={`Data updated after the ${lastRace.raceName}`}
          link={`/api/${CURRENT_YEAR}/${lastRace.round}/race`}
        />
      )}
    </main>
  )
}
