import { NextResponse } from "next/server"
import {
  apiNotFound,
  apiResponse,
  convertToTimezone,
  formatResultCircuit,
  formatSprintDriver,
  formatTeam,
  getLimitAndOffset,
  toPosition,
} from "@/lib/utils"
import { db } from "@/db"
import {
  championships,
  circuits,
  drivers,
  races,
  sprintQualy,
  teams,
} from "@/db/migrations/schema"
import { eq, and, asc } from "drizzle-orm"

export const revalidate = 600

export async function GET(request: Request, context: any) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)
  try {
    const { searchParams } = new URL(request.url)
    const timezone = searchParams.get("timezone")
    const { year, round } = await context.params

    const sprintQualyResults = await db
      .select()
      .from(sprintQualy)
      .innerJoin(races, eq(races.raceId, sprintQualy.raceId))
      .innerJoin(
        championships,
        eq(races.championshipId, championships.championshipId)
      )
      .innerJoin(drivers, eq(sprintQualy.driverId, drivers.driverId))
      .innerJoin(teams, eq(sprintQualy.teamId, teams.teamId))
      .innerJoin(circuits, eq(races.circuit, circuits.circuitId))
      .where(
        and(eq(races.round, round), eq(races.championshipId, `f1_${year}`))
      )
      .limit(limit)
      .offset(offset)
      .orderBy(asc(sprintQualy.gridPosition))

    if (sprintQualyResults.length === 0) {
      return apiNotFound(
        request,
        "No sprint qualy results found for this round. Try with other one."
      )
    }

    const { date: localDate, time: localTime } = convertToTimezone(
      sprintQualyResults[0].Races.sprintQualyDate,
      sprintQualyResults[0].Races.sprintQualyTime,
      timezone
    )

    // Procesamos los datos
    const processedData = sprintQualyResults.map((row) => ({
      sprintQualyId: row.Sprint_Qualy.sprintQualyId,
      driverId: row.Sprint_Qualy.driverId,
      teamId: row.Sprint_Qualy.teamId,
      sq1: row.Sprint_Qualy.sq1,
      sq2: row.Sprint_Qualy.sq2,
      sq3: row.Sprint_Qualy.sq3,
      gridPosition: toPosition(row.Sprint_Qualy.gridPosition),
      driver: formatSprintDriver(row.Drivers),
      team: formatTeam(row.Teams),
    }))

    return apiResponse(request, {
      limit,
      offset,
      timezone: timezone || undefined,
      total: sprintQualyResults.length,
      season: parseInt(year),
      races: {
        round: Number(round),
        date: localDate,
        time: localTime,
        url: sprintQualyResults[0].Races.url,
        raceId: sprintQualyResults[0].Races.raceId,
        raceName: sprintQualyResults[0].Races.raceName,
        circuit: formatResultCircuit(sprintQualyResults[0].Circuits),
        results: processedData,
      },
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
