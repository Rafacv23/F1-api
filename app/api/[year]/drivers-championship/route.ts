import { NextResponse } from "next/server"
import { SITE_NAME } from "@/lib/constants"
import {
  apiNotFound,
  apiResponse,
  formatDriver,
  formatStandingTeam,
  getLimitAndOffset,
} from "@/lib/utils"
import { db } from "@/db"
import { driverClassifications, drivers, teams } from "@/db/migrations/schema"
import { asc, eq } from "drizzle-orm"

export const revalidate = 600

export async function GET(request: Request, context: any) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)
  try {
    const { year } = context.params

    const driverStandings = await db
      .select()
      .from(driverClassifications)
      .innerJoin(drivers, eq(driverClassifications.driverId, drivers.driverId))
      .innerJoin(teams, eq(driverClassifications.teamId, teams.teamId))
      .where(eq(driverClassifications.championshipId, `f1_${year}`))
      .orderBy(asc(driverClassifications.position))
      .limit(limit)
      .offset(offset)

    if (driverStandings.length === 0) {
      return apiNotFound(
        request,
        "No drivers championship found for this year, try with other one."
      )
    }

    const formattedDriverStandings = driverStandings.map((driver) => {
      // Standings omit driverId from the nested driver (it's on the row).
      const { driverId: _, ...driverInfo } = formatDriver(driver.Drivers)
      return {
        classificationId: driver.Driver_Classifications.classificationId,
        driverId: driver.Driver_Classifications.driverId,
        teamId: driver.Driver_Classifications.teamId,
        points: driver.Driver_Classifications.points,
        position: driver.Driver_Classifications.position,
        wins: driver.Driver_Classifications.wins ?? 0,
        driver: driverInfo,
        team: formatStandingTeam(driver.Teams),
      }
    })

    return apiResponse(request, {
      api: SITE_NAME, // legacy value kept for output compatibility
      limit,
      offset,
      total: driverStandings.length,
      season: parseInt(year),
      championshipId: `f1_${year}`,
      drivers_championship: formattedDriverStandings,
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
