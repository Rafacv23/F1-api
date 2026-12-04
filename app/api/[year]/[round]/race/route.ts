import { NextResponse } from "next/server"
import {
  apiNotFound,
  apiResponse,
  toPosition,
  convertToTimezone,
  formatResultCircuit,
  formatResultDriver,
  formatResultTeam,
  getLimitAndOffset,
} from "@/lib/utils"
import { db } from "@/db"
import { eq, and } from "drizzle-orm"
import {
  circuits,
  drivers,
  races,
  results,
  teams,
} from "@/db/migrations/schema"

export const revalidate = 600

export async function GET(request: Request, context: any) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)

  try {
    const { searchParams } = new URL(request.url)
    const timezone = searchParams.get("timezone")
    const { year, round } = await context.params
    const roundNumber = Number(round)

    if (!Number.isInteger(roundNumber)) {
      return apiNotFound(
        request,
        "No race found for this round. Try with other one.",
      )
    }

    const raceData = await db
      .select()
      .from(races)
      .innerJoin(circuits, eq(races.circuit, circuits.circuitId))
      .where(
        and(
          eq(races.championshipId, `f1_${year}`),
          eq(races.round, roundNumber),
        ),
      )
      .limit(1)

    if (raceData.length === 0) {
      return apiNotFound(
        request,
        "No race found for this round. Try with other one.",
      )
    }

    const race = raceData[0]

    const resultsData = await db
      .select()
      .from(results)
      .innerJoin(drivers, eq(results.driverId, drivers.driverId))
      .innerJoin(teams, eq(results.teamId, teams.teamId))
      .where(eq(results.raceId, race.Races.raceId))
      .orderBy(results.finishingPosition)
      .limit(limit)
      .offset(offset)

    if (resultsData.length === 0) {
      return apiNotFound(
        request,
        "No race results found for this round. Try with other one.",
      )
    }

    const { date: localDate, time: localTime } = convertToTimezone(
      raceData[0].Races.raceDate,
      raceData[0].Races.raceTime,
      timezone,
    )

    // Procesamos los datos de los resultados
    const processedData = resultsData.map((result) => ({
      position: toPosition(result.Results.finishingPosition),
      driverId: result.Results.driverId,
      teamId: result.Results.teamId,
      points: result.Results.pointsObtained,
      gridPosition: toPosition(result.Results.gridPosition),
      time: result.Results.raceTime,
      fastLap: result.Results.fastLap,
      retired: result.Results.retired,
      driver: formatResultDriver(result.Drivers),
      team: formatResultTeam(result.Teams),
    }))

    return apiResponse(request, {
      limit,
      offset,
      timezone: timezone || undefined,
      total: resultsData.length,
      season: parseInt(year),
      races: {
        round: roundNumber,
        date: localDate,
        time: localTime,
        url: race.Races.url,
        raceId: race.Races.raceId,
        raceName: race.Races.raceName,
        circuit: formatResultCircuit(race.Circuits),
        results: processedData,
      },
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
