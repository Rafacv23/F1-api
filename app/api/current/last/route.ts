import { NextResponse } from "next/server"
import { CURRENT_YEAR, SITE_URL } from "@/lib/constants"
import { apiNotFound, apiResponse, formatRace, getDay } from "@/lib/utils"
import { db } from "@/db"
import {
  championships,
  circuits,
  drivers,
  races,
  teams,
} from "@/db/migrations/schema"
import { lte, and, eq, desc } from "drizzle-orm"

export const revalidate = 120

export async function GET(request: Request) {
  try {
    const year = CURRENT_YEAR
    const today = getDay()

    const { searchParams } = new URL(request.url)
    const timezone = searchParams.get("timezone")

    const championshipData = await db
      .select()
      .from(championships)
      .where(eq(championships.year, year))
      .limit(1)

    if (championshipData.length === 0) {
      return apiNotFound(
        request,
        "No seasons found for this year, try with another one.",
      )
    }

    const championship = championshipData[0]

    const seasonData = await db
      .select()
      .from(races)
      .innerJoin(circuits, eq(races.circuit, circuits.circuitId))
      .leftJoin(drivers, eq(races.winnerId, drivers.driverId))
      .leftJoin(teams, eq(races.teamWinnerId, teams.teamId))
      .where(
        and(
          eq(races.championshipId, championship.championshipId),
          lte(races.raceDate, today),
        ),
      )
      .limit(1)
      .orderBy(desc(races.round))

    if (seasonData.length === 0) {
      return apiNotFound(
        request,
        "No races found for this season, try with another one.",
      )
    }

    const formattedData = seasonData.map((race) => formatRace(race, timezone))

    return apiResponse(
      request,
      {
        // legacy value kept for output compatibility
        url: `${SITE_URL}/api/current/last`,
        timezone: timezone || undefined,
        total: formattedData.length,
        season: year,
        round: formattedData[0].round,
        championship,
        race: formattedData,
      },
      "public, s-maxage=120, max-age=30, stale-while-revalidate=600, stale-if-error=86400"
    )
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
