import { NextResponse } from "next/server"
import { CURRENT_YEAR } from "@/lib/constants"
import {
  apiNotFound,
  apiResponse,
  formatDriver,
  formatTeam,
  getLimitAndOffset,
} from "@/lib/utils"
import { db } from "@/db"
import {
  constructorsClassifications,
  driverClassifications,
  drivers,
  teams,
} from "@/db/migrations/schema"
import { and, eq } from "drizzle-orm"

export const revalidate = 600

export async function GET(request: Request, context: any) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)
  try {
    const year = CURRENT_YEAR
    const { teamId } = await context.params

    const data = await db
      .select({
        drivers,
        teams,
        driverClassifications,
        constructorsClassifications,
      })
      .from(driverClassifications)
      .innerJoin(teams, eq(driverClassifications.teamId, teams.teamId))
      .innerJoin(drivers, eq(driverClassifications.driverId, drivers.driverId))
      .innerJoin(
        constructorsClassifications,
        and(
          eq(constructorsClassifications.teamId, teamId),
          eq(constructorsClassifications.championshipId, `f1_${year}`)
        )
      )
      .where(
        and(
          eq(driverClassifications.teamId, teamId),
          eq(driverClassifications.championshipId, `f1_${year}`)
        )
      )
      .groupBy(driverClassifications.driverId)
      .orderBy(driverClassifications.points)
      .limit(limit || 4)
      .offset(offset || 0)

    if (data.length === 0) {
      return apiNotFound(
        request,
        "No team or drivers found for this year and team ID."
      )
    }

    // Procesamos los datos
    const processedData = data.map((driver) => {
      return {
        driver: {
          ...formatDriver(driver.drivers),
          points: driver.driverClassifications.points,
          position: driver.driverClassifications.position,
          wins: driver.driverClassifications.wins,
        },
      }
    })

    // Split `url` off so it stays last, after the standings fields.
    const { url, ...team } = formatTeam(data[0].teams)

    return apiResponse(request, {
      total: processedData.length,
      limit,
      offset,
      season: year,
      teamId,
      team: {
        ...team,
        points: data[0].constructorsClassifications.points,
        position: data[0].constructorsClassifications.position,
        wins: data[0].constructorsClassifications.wins,
        url,
      },
      drivers: processedData,
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
