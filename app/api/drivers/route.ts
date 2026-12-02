import { NextResponse } from "next/server"
import {
  apiNotFound,
  apiResponse,
  formatDriver,
  getLimitAndOffset,
} from "@/lib/utils"
import { db } from "@/db"
import { drivers } from "@/db/migrations/schema"

export const revalidate = 600

export async function GET(request: Request) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)
  try {
    const driversData = await db
      .select()
      .from(drivers)
      .limit(limit)
      .offset(offset)
      .orderBy(drivers.driverId)

    if (driversData.length === 0) {
      return apiNotFound(request, "No drivers found.")
    }

    const formattedDrivers = driversData.map(formatDriver)

    return apiResponse(request, {
      limit,
      offset,
      total: formattedDrivers.length,
      drivers: formattedDrivers,
    })
  } catch (error) {
    console.error("Error:", error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
