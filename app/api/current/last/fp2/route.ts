import { NextResponse } from "next/server"
import { CURRENT_YEAR } from "@/lib/constants"
import {
  apiNotFound,
  apiResponse,
  convertToTimezone,
  formatPracticeDriver,
  formatRaceCircuit,
  formatResultTeam,
  getDay,
  getLimitAndOffset,
} from "@/lib/utils"
import { db } from "@/db"
import { eq, and, desc, lte } from "drizzle-orm"
import { circuits, drivers, fp2, races, teams } from "@/db/migrations/schema"

export const revalidate = 600

export async function GET(request: Request) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)
  try {
    const { searchParams } = new URL(request.url)
    const timezone = searchParams.get("timezone")
    const year = CURRENT_YEAR
    const today = getDay()

    const raceData = await db
      .select()
      .from(races)
      .innerJoin(circuits, eq(races.circuit, circuits.circuitId))
      .where(
        and(lte(races.fp2Date, today), eq(races.championshipId, `f1_${year}`))
      )
      .orderBy(desc(races.fp2Date), desc(races.round))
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
      .limit(limit || 20)
      .offset(offset)
      .orderBy(fp2.time)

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
      season: year,
      races: {
        round: race.Races.round,
        fp2Date: localDate,
        fp2Time: localTime,
        url: race.Races.url,
        raceId: race.Races.raceId,
        raceName: race.Races.raceName,
        circuit: formatRaceCircuit(race.Circuits),
        fp2Results: processedData,
      },
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
