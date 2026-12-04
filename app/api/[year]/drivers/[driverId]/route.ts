import { NextResponse } from "next/server"
import {
  apiNotFound,
  apiResponse,
  formatDriver,
  formatTeam,
  getLimitAndOffset,
  toPosition,
} from "@/lib/utils"
import { db } from "@/db"
import {
  circuits,
  drivers,
  races,
  results,
  sprintRace,
  teams,
} from "@/db/migrations/schema"
import { eq, and } from "drizzle-orm"

export const revalidate = 600

export async function GET(request: Request, context: any) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)
  try {
    const { year, driverId } = await context.params

    const sprintResultsData = await db
      .select({
        raceId: sprintRace.raceId,
        finishingPosition: sprintRace.finishingPosition,
        gridPosition: sprintRace.gridPosition,
        raceTime: sprintRace.raceTime,
        pointsObtained: sprintRace.pointsObtained,
        retired: sprintRace.retired,
      })
      .from(sprintRace)
      .innerJoin(races, eq(sprintRace.raceId, races.raceId))
      .where(
        and(
          eq(sprintRace.driverId, driverId),
          eq(races.championshipId, `f1_${year}`)
        )
      )

    const resultsData = await db
      .select()
      .from(results)
      .innerJoin(races, eq(results.raceId, races.raceId))
      .innerJoin(drivers, eq(results.driverId, drivers.driverId))
      .innerJoin(teams, eq(results.teamId, teams.teamId))
      .innerJoin(circuits, eq(races.circuit, circuits.circuitId))
      //.leftJoin(sprintRace, eq(results.raceId, sprintRace.raceId))
      .where(
        and(
          eq(races.championshipId, `f1_${year}`),
          eq(results.driverId, driverId)
        )
      )
      .orderBy(races.round)
      .limit(limit)
      .offset(offset)

    if (resultsData.length === 0) {
      return apiNotFound(
        request,
        "No results found for this driver and year, try with another one."
      )
    }

    const sprintResultsByRaceId = new Map(
      sprintResultsData.map((sprint) => [sprint.raceId, sprint])
    )

    // Procesamos los datos
    const processedData = resultsData.map((row) => {
      const sprintResult = sprintResultsByRaceId.get(row.Races.raceId)

      return {
        race: {
          raceId: row.Races.raceId,
          name: row.Races.raceName,
          round: row.Races.round,
          date: row.Races.raceDate,
          circuit: {
            circuitId: row.Circuits.circuitId,
            name: row.Circuits.circuitName,
            country: row.Circuits.country,
            city: row.Circuits.city,
            length: row.Circuits.circuitLength,
            lapRecord: row.Circuits.lapRecord,
            firstParticipationYear: row.Circuits.firstParticipationYear,
            numberOfCorners: row.Circuits.numberOfCorners,
            fastestLapDriverId: row.Circuits.fastestLapDriverId,
            fastestLapTeamId: row.Circuits.fastestLapTeamId,
            fastestLapYear: row.Circuits.fastestLapYear,
          },
        },
        result: {
          finishingPosition: toPosition(row.Results.finishingPosition),
          gridPosition: toPosition(row.Results.gridPosition),
          raceTime: row.Results.raceTime,
          pointsObtained: row.Results.pointsObtained,
          retired: row.Results.retired,
        },
        sprintResult: sprintResult
          ? {
              finishingPosition: toPosition(sprintResult.finishingPosition),
              gridPosition: toPosition(sprintResult.gridPosition),
              raceTime: sprintResult.raceTime,
              pointsObtained: sprintResult.pointsObtained,
              retired: sprintResult.retired,
            }
          : null,
      }
    })

    return apiResponse(request, {
      limit,
      offset,
      total: processedData.length,
      season: parseInt(year),
      championshipId: `f1_${year}`,
      driver: formatDriver(resultsData[0].Drivers),
      team: formatTeam(resultsData[0].Teams),
      results: processedData,
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
