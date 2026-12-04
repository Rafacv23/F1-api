import { NextResponse } from "next/server"
import {
  apiNotFound,
  apiResponse,
  toPosition,
  convertToTimezone,
  formatResultCircuit,
  formatSprintDriver,
  formatTeam,
  getLimitAndOffset,
} from "@/lib/utils"
import { db } from "@/db"
import { eq, and, asc } from "drizzle-orm"
import {
  championships,
  circuits,
  drivers,
  races,
  sprintRace,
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

    const sprintRaceResults = await db
      .select()
      .from(sprintRace)
      .innerJoin(races, eq(races.raceId, sprintRace.raceId))
      .innerJoin(
        championships,
        eq(races.championshipId, championships.championshipId)
      )
      .innerJoin(drivers, eq(sprintRace.driverId, drivers.driverId))
      .innerJoin(teams, eq(sprintRace.teamId, teams.teamId))
      .innerJoin(circuits, eq(races.circuit, circuits.circuitId))
      .where(
        and(eq(races.round, round), eq(races.championshipId, `f1_${year}`))
      )
      .limit(limit)
      .offset(offset)
      .orderBy(asc(sprintRace.finishingPosition))

    if (sprintRaceResults.length === 0) {
      return apiNotFound(
        request,
        "No sprint race results found for this round. Try with other one."
      )
    }

    const { date: localDate, time: localTime } = convertToTimezone(
      sprintRaceResults[0].Races.sprintRaceDate,
      sprintRaceResults[0].Races.sprintRaceTime,
      timezone
    )

    // Procesamos los datos
    const processedData = sprintRaceResults.map((row) => ({
      sprintRaceId: row.Sprint_Race.sprintRaceId,
      driverId: row.Sprint_Race.driverId,
      teamId: row.Sprint_Race.teamId,
      position: toPosition(row.Sprint_Race.finishingPosition),
      gridPosition: toPosition(row.Sprint_Race.gridPosition),
      points: row.Sprint_Race.pointsObtained,
      driver: formatSprintDriver(row.Drivers),
      team: formatTeam(row.Teams),
    }))

    return apiResponse(request, {
      limit,
      offset,
      timezone: timezone || undefined,
      total: sprintRaceResults.length,
      season: parseInt(year),
      races: {
        round: Number(round),
        date: localDate,
        time: localTime,
        url: sprintRaceResults[0].Races.url,
        raceId: sprintRaceResults[0].Races.raceId,
        raceName: sprintRaceResults[0].Races.raceName,
        circuit: formatResultCircuit(sprintRaceResults[0].Circuits),
        results: processedData,
      },
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
