import { NextResponse } from "next/server"
import {
  apiNotFound,
  apiResponse,
  convertToTimezone,
  formatPracticeDriver,
  formatRaceCircuit,
  formatResultTeam,
  getLimitAndOffset,
} from "@/lib/utils"
import { circuits, drivers, fp1, races, teams } from "@/db/migrations/schema"
import { eq, and, asc } from "drizzle-orm"
import { db } from "@/db"

export const revalidate = 600

export async function GET(request: Request, context: any) {
  const queryParams = new URL(request.url).searchParams

  const { limit, offset } = getLimitAndOffset(queryParams)
  try {
    const { searchParams } = new URL(request.url)
    const timezone = searchParams.get("timezone")

    const { year, round } = context.params
    const roundNumber = Number(round)

    if (!Number.isInteger(roundNumber)) {
      return apiNotFound(
        request,
        "No fp1 results found for this round. Try with other one."
      )
    }

    const raceData = await db
      .select()
      .from(races)
      .innerJoin(circuits, eq(races.circuit, circuits.circuitId))
      .where(and(eq(races.round, roundNumber), eq(races.championshipId, `f1_${year}`)))
      .limit(1)

    if (raceData.length === 0) {
      return apiNotFound(
        request,
        "No fp1 results found for this round. Try with other one."
      )
    }

    const race = raceData[0]

    const fp1Data = await db
      .select()
      .from(fp1)
      .innerJoin(drivers, eq(fp1.driverId, drivers.driverId))
      .innerJoin(teams, eq(fp1.teamId, teams.teamId))
      .where(eq(fp1.raceId, race.Races.raceId))
      .limit(limit)
      .offset(offset)
      .orderBy(asc(fp1.time))

    if (fp1Data.length === 0) {
      return apiNotFound(
        request,
        "No fp1 results found for this round. Try with other one."
      )
    }

    const { date: localDate, time: localTime } = convertToTimezone(
      race.Races.fp1Date,
      race.Races.fp1Time,
      timezone
    )

    // Procesamos los datos
    const processedData = fp1Data.map((row) => ({
      fp1Id: row.FP1.fp1Id,
      driverId: row.FP1.driverId,
      teamId: row.FP1.teamId,
      time: row.FP1.time,
      driver: formatPracticeDriver(row.Drivers),
      team: formatResultTeam(row.Teams),
    }))

    return apiResponse(
      request,
      {
        limit,
        offset,
        timezone: timezone || undefined,
        total: fp1Data.length,
        season: parseInt(year),
        races: {
          round: round,
          fp1Date: localDate,
          fp1Time: localTime,
          url: race.Races.url,
          raceId: race.Races.raceId,
          raceName: race.Races.raceName,
          circuit: formatRaceCircuit(race.Circuits),
          fp1Results: processedData,
        },
      },
      "public, max-age=600, stale-while-revalidate=30"
    )
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
