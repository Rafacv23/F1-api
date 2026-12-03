import { NextResponse } from "next/server"
import {
  apiNotFound,
  apiResponse,
  formatDriver,
  getLimitAndOffset,
} from "@/lib/utils"
import { CURRENT_YEAR } from "@/lib/constants"
import { eq, asc } from "drizzle-orm"
import { driverClassifications, drivers } from "@/db/migrations/schema"
import { db } from "@/db"

export const revalidate = 600

export async function GET(request: Request) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)
  try {
    const year = CURRENT_YEAR

    const driversData = await db
      .select({ driver: drivers, teamId: driverClassifications.teamId })
      .from(drivers)
      .innerJoin(
        driverClassifications,
        eq(drivers.driverId, driverClassifications.driverId)
      )
      .where(eq(driverClassifications.championshipId, `f1_${year}`))
      .limit(limit)
      .offset(offset)
      .orderBy(asc(driverClassifications.position))

    if (driversData.length === 0) {
      return apiNotFound(
        request,
        "No drivers found for this year, try with another one."
      )
    }

    return apiResponse(request, {
      limit,
      offset,
      total: driversData.length,
      season: year,
      championshipId: `f1_${year}`,
      drivers: driversData.map((row) => ({
        ...formatDriver(row.driver),
        teamId: row.teamId,
      })),
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
