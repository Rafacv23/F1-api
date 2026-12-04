import { NextResponse } from "next/server"
import { apiNotFound, apiResponse, formatDriver } from "@/lib/utils"
import { db } from "@/db"
import { drivers } from "@/db/migrations/schema"
import { eq } from "drizzle-orm"

export const revalidate = 600

export async function GET(request: Request, context: any) {
  try {
    const { driverId } = await context.params
    const limit = 1

    const driverData = await db
      .select()
      .from(drivers)
      .where(eq(drivers.driverId, driverId))
      .limit(limit)

    if (driverData.length === 0) {
      return apiNotFound(
        request,
        "No driver found for this id, try with other one."
      )
    }

    const formattedDriver = driverData.map(formatDriver)

    return apiResponse(request, {
      total: formattedDriver.length,
      driver: formattedDriver,
    })
  } catch (error) {
    console.error("Error:", error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
