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
import { db } from "@/db"
import { eq, and, asc } from "drizzle-orm"
import { circuits, drivers, fp3, races, teams } from "@/db/migrations/schema"

export const revalidate = 600

export async function GET(request: Request, context: any) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)
  try {
    const { year, round } = await context.params
    const roundNumber = Number(round)
    const { searchParams } = new URL(request.url)
    const timezone = searchParams.get("timezone")

    if (!Number.isInteger(roundNumber)) {
      return apiNotFound(
        request,
        "No fp3 results found for this round. Try with other one."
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
        "No fp3 results found for this round. Try with other one."
      )
    }

    const race = raceData[0]

    const fp3Data = await db
      .select()
      .from(fp3)
      .innerJoin(drivers, eq(fp3.driverId, drivers.driverId))
      .innerJoin(teams, eq(fp3.teamId, teams.teamId))
      .where(eq(fp3.raceId, race.Races.raceId))
      .limit(limit)
      .offset(offset)
      .orderBy(asc(fp3.time))

    if (fp3Data.length === 0) {
      return apiNotFound(
        request,
        "No fp3 results found for this round. Try with other one."
      )
    }

    const { date: localDate, time: localTime } = convertToTimezone(
      race.Races.fp3Date,
      race.Races.fp3Time,
      timezone
    )

    // Procesamos los datos
    const processedData = fp3Data.map((row) => ({
      fp3Id: row.FP3.fp3Id,
      driverId: row.FP3.driverId,
      teamId: row.FP3.teamId,
      time: row.FP3.time,
      driver: formatPracticeDriver(row.Drivers),
      team: formatResultTeam(row.Teams),
    }))

    return apiResponse(request, {
      limit,
      offset,
      timezone: timezone || undefined,
      total: fp3Data.length,
      season: parseInt(year),
      races: {
        round: roundNumber,
        fp3Date: localDate,
        fp3Time: localTime,
        url: race.Races.url,
        raceId: race.Races.raceId,
        raceName: race.Races.raceName,
        circuit: formatRaceCircuit(race.Circuits),
        results: processedData,
      },
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
