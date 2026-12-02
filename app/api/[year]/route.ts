import { db } from "@/db"
import {
  championships,
  circuits,
  drivers,
  races,
  teams,
} from "@/db/migrations/schema"
import {
  apiNotFound,
  apiResponse,
  formatRace,
  getLimitAndOffset,
} from "@/lib/utils"
import { eq } from "drizzle-orm"
import { NextResponse } from "next/server"

export const revalidate = 600

export async function GET(request: Request, context: any) {
  try {
    const { year } = context.params
    const queryParams = new URL(request.url).searchParams
    const { limit, offset } = getLimitAndOffset(queryParams)
    const timezone = queryParams.get("timezone")

    const championshipData = await db
      .select()
      .from(championships)
      .where(eq(championships.year, year))
      .limit(1)

    if (championshipData.length === 0) {
      return apiNotFound(
        request,
        "No seasons found for this year, try with another one."
      )
    }

    const championship = championshipData[0]

    const seasonData = await db
      .select()
      .from(races)
      .innerJoin(circuits, eq(races.circuit, circuits.circuitId))
      .leftJoin(drivers, eq(races.winnerId, drivers.driverId))
      .leftJoin(teams, eq(races.teamWinnerId, teams.teamId))
      .where(eq(races.championshipId, championship.championshipId))
      .limit(limit)
      .offset(offset)
      .orderBy(races.round, races.raceId)

    if (seasonData.length === 0) {
      return apiNotFound(
        request,
        "No races found for this season, try with another one."
      )
    }

    const formattedData = seasonData.map((race) => formatRace(race, timezone))

    return apiResponse(
      request,
      {
        limit,
        offset,
        timezone: timezone || undefined,
        total: formattedData.length,
        season: parseInt(year),
        championship,
        races: formattedData,
      },
      "public, max-age=600, stale-while-revalidate=30"
    )
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
