import { NextResponse } from "next/server"
import { CURRENT_YEAR } from "@/lib/constants"
import {
  apiNotFound,
  apiResponse,
  toPosition,
  formatRaceCircuit,
  formatResultDriver,
  formatResultTeam,
  getDay,
  getLimitAndOffset,
} from "@/lib/utils"
import { db } from "@/db"
import {
  circuits,
  drivers,
  races,
  sprintRace,
  teams,
} from "@/db/migrations/schema"
import { and, desc, eq, lte } from "drizzle-orm"

export const revalidate = 600

export async function GET(request: Request) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)

  try {
    const year = CURRENT_YEAR
    const today = getDay()

    const lastSprintRace = await db
      .select()
      .from(races)
      .where(
        and(
          eq(races.championshipId, `f1_${year}`),
          lte(races.sprintRaceDate, today),
        ),
      )
      .orderBy(desc(races.sprintRaceDate), desc(races.round))
      .limit(1)

    if (lastSprintRace.length === 0) {
      return apiNotFound(
        request,
        "No sprint race results found for this season yet.",
      )
    }

    const race = lastSprintRace[0]

    const sprintRaceData = await db
      .select()
      .from(sprintRace)
      .innerJoin(drivers, eq(sprintRace.driverId, drivers.driverId))
      .innerJoin(teams, eq(sprintRace.teamId, teams.teamId))
      .innerJoin(races, eq(sprintRace.raceId, races.raceId))
      .innerJoin(circuits, eq(races.circuit, circuits.circuitId))
      .where(eq(sprintRace.raceId, race.raceId))
      .orderBy(sprintRace.finishingPosition)
      .limit(limit)
      .offset(offset)

    if (sprintRaceData.length === 0) {
      return apiNotFound(
        request,
        "No sprint race results found for this round. Try with other one.",
      )
    }

    const processedData = sprintRaceData.map((row) => ({
      sprintRaceId: row.Sprint_Race.sprintRaceId,
      driverId: row.Sprint_Race.driverId,
      teamId: row.Sprint_Race.teamId,
      position: toPosition(row.Sprint_Race.finishingPosition),
      points: row.Sprint_Race.pointsObtained,
      gridPosition: toPosition(row.Sprint_Race.gridPosition),
      laps: row.Sprint_Race.laps,
      time: row.Sprint_Race.raceTime,
      retired: row.Sprint_Race.retired,
      driver: formatResultDriver(row.Drivers),
      team: formatResultTeam(row.Teams),
    }))

    return apiResponse(
      request,
      {
        limit,
        offset,
        total: processedData.length,
        season: year,
        races: {
          date: race.sprintRaceDate,
          time: race.sprintRaceTime,
          raceId: race.raceId,
          raceName: race.raceName,
          round: race.round,
          url: race.url,
          circuit: formatRaceCircuit(sprintRaceData[0].Circuits),
          results: processedData,
        },
      }
    )
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
