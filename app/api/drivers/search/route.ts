import { NextResponse } from "next/server"
import {
  apiNotFound,
  apiResponse,
  formatDriver,
  getLimitAndOffset,
} from "@/lib/utils"
import { db } from "@/db"
import { drivers } from "@/db/migrations/schema"
import { like, or } from "drizzle-orm"

export const revalidate = 600

export async function GET(request: Request) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)
  const query = queryParams.get("q") ?? ""
  try {
    const driversData = await db
      .select()
      .from(drivers)
      .where(
        or(
          like(drivers.surname, `%${query}%`),
          like(drivers.name, `%${query}%`)
        )
      )
      .limit(limit)
      .offset(offset)
      .orderBy(drivers.driverId)

    if (driversData.length === 0) {
      return apiNotFound(request, "No drivers found.")
    }

    const formattedDrivers = driversData.map(formatDriver)

    return apiResponse(
      request,
      {
        limit,
        offset,
        query,
        total: formattedDrivers.length,
        drivers: formattedDrivers,
      },
      "public, max-age=300, stale-while-revalidate=30"
    )
  } catch (error) {
    console.error("Error:", error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
