import { NextResponse } from "next/server"
import { apiNotFound, apiResponse, formatRace } from "@/lib/utils"
import { db } from "@/db"
import {
  championships,
  circuits,
  drivers,
  races,
  teams,
} from "@/db/migrations/schema"
import { and, eq } from "drizzle-orm"

export const revalidate = 600

export async function GET(request: Request, context: any) {
  try {
    const { year, round } = context.params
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
      .where(
        and(
          eq(races.championshipId, championship.championshipId),
          eq(races.round, round)
        )
      )
      .limit(1)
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
        total: formattedData.length,
        timezone: timezone ?? undefined,
        season: parseInt(year),
        round,
        championship,
        race: formattedData,
      },
      "public, max-age=600, stale-while-revalidate=30"
    )
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
