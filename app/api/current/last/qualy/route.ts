import { NextResponse } from "next/server"
import { CURRENT_YEAR } from "@/lib/constants"
import {
  apiNotFound,
  apiResponse,
  convertToTimezone,
  formatResultCircuit,
  formatResultDriver,
  formatResultTeam,
  getDay,
  getLimitAndOffset,
  toPosition,
} from "@/lib/utils"
import { db } from "@/db"
import {
  circuits,
  classifications,
  drivers,
  races,
  teams,
} from "@/db/migrations/schema"
import { eq, and, desc, lte, asc } from "drizzle-orm"

export const revalidate = 600

export async function GET(request: Request) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)

  try {
    const { searchParams } = new URL(request.url)
    const timezone = searchParams.get("timezone")

    const year = CURRENT_YEAR
    const today = getDay()

    const lastRace = await db
      .select()
      .from(races)
      .innerJoin(circuits, eq(races.circuit, circuits.circuitId))
      .where(
        and(
          lte(races.qualyDate, today),
          eq(races.championshipId, `f1_${year}`)
        )
      )
      .orderBy(desc(races.qualyDate), desc(races.round))
      .limit(1)

    if (lastRace.length === 0) {
      return apiNotFound(
        request,
        "No qualifying results found for the current season."
      )
    }

    const race = lastRace[0]

    const qualyData = await db
      .select()
      .from(classifications)
      .innerJoin(drivers, eq(classifications.driverId, drivers.driverId))
      .innerJoin(teams, eq(classifications.teamId, teams.teamId))
      .where(eq(classifications.raceId, race.Races.raceId))
      .limit(limit || 20)
      .offset(offset)
      .orderBy(asc(classifications.gridPosition))

    if (qualyData.length === 0) {
      return apiNotFound(
        request,
        "No qualifying results found for the last race."
      )
    }

    const { date: localDate, time: localTime } = convertToTimezone(
      race.Races.qualyDate,
      race.Races.qualyTime,
      timezone
    )

    const processedData = qualyData.map((row) => ({
      classificationId: row.Classifications.classificationId,
      driverId: row.Classifications.driverId,
      teamId: row.Classifications.teamId,
      q1: row.Classifications.q1,
      q2: row.Classifications.q2,
      q3: row.Classifications.q3,
      gridPosition: toPosition(row.Classifications.gridPosition),
      driver: formatResultDriver(row.Drivers),
      team: formatResultTeam(row.Teams),
    }))

    return apiResponse(request, {
      limit,
      offset,
      timezone: timezone || undefined,
      total: qualyData.length,
      season: year,
      races: {
        round: race.Races.round,
        qualyTime: localTime,
        qualyDate: localDate,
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
