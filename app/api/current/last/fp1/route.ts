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
import { circuits, drivers, fp1, races, teams } from "@/db/migrations/schema"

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
        and(lte(races.fp1Date, today), eq(races.championshipId, `f1_${year}`))
      )
      .orderBy(desc(races.fp1Date), desc(races.round))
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
      .limit(limit || 20)
      .offset(offset)
      .orderBy(fp1.time)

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

    const processedData = fp1Data.map((row) => ({
      fp1Id: row.FP1.fp1Id,
      driverId: row.FP1.driverId,
      teamId: row.FP1.teamId,
      time: row.FP1.time,
      driver: formatPracticeDriver(row.Drivers),
      team: formatResultTeam(row.Teams),
    }))

    return apiResponse(request, {
      limit,
      offset,
      timezone: timezone || undefined,
      total: fp1Data.length,
      season: year,
      races: {
        round: race.Races.round,
        fp1Date: localDate,
        fp1Time: localTime,
        url: race.Races.url,
        raceId: race.Races.raceId,
        raceName: race.Races.raceName,
        circuit: formatRaceCircuit(race.Circuits),
        fp1Results: processedData,
      },
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
