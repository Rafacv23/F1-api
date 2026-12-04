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
import { circuits, drivers, fp2, races, teams } from "@/db/migrations/schema"
import { eq, and, asc } from "drizzle-orm"

//revalidate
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
        "No fp2 results found for this round. Try with other one."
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
        "No fp2 results found for this round. Try with other one."
      )
    }

    const race = raceData[0]

    const fp2Data = await db
      .select()
      .from(fp2)
      .innerJoin(drivers, eq(fp2.driverId, drivers.driverId))
      .innerJoin(teams, eq(fp2.teamId, teams.teamId))
      .where(eq(fp2.raceId, race.Races.raceId))
      .limit(limit)
      .offset(offset)
      .orderBy(asc(fp2.time))

    if (fp2Data.length === 0) {
      return apiNotFound(
        request,
        "No fp2 results found for this round. Try with other one."
      )
    }

    const { date: localDate, time: localTime } = convertToTimezone(
      race.Races.fp2Date,
      race.Races.fp2Time,
      timezone
    )

    // Procesamos los datos
    const processedData = fp2Data.map((row) => ({
      fp2Id: row.FP2.fp2Id,
      driverId: row.FP2.driverId,
      teamId: row.FP2.teamId,
      time: row.FP2.time,
      driver: formatPracticeDriver(row.Drivers),
      team: formatResultTeam(row.Teams),
    }))

    return apiResponse(request, {
      limit,
      offset,
      timezone: timezone || undefined,
      total: fp2Data.length,
      season: parseInt(year),
      races: {
        round: roundNumber,
        fp2Date: localDate,
        fp2Time: localTime,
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
