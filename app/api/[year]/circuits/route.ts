import { NextResponse } from "next/server"
import {
  apiNotFound,
  apiResponse,
  formatCircuit,
  getLimitAndOffset,
} from "@/lib/utils"
import { SITE_NAME } from "@/lib/constants"
import { db } from "@/db"
import { circuits, races } from "@/db/migrations/schema"
import { eq } from "drizzle-orm"

export const revalidate = 600

export async function GET(request: Request, context: any) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)
  try {
    const { year } = context.params

    const circuitsData = await db
      .select({ circuit: circuits })
      .from(circuits)
      .innerJoin(races, eq(circuits.circuitId, races.circuit))
      .where(eq(races.championshipId, `f1_${year}`))
      .limit(limit)
      .offset(offset)

    if (circuitsData.length === 0) {
      return apiNotFound(
        request,
        "No circuits found for this year. Try with other one."
      )
    }

    return apiResponse(request, {
      api: SITE_NAME, // legacy value kept for output compatibility
      limit,
      offset,
      total: circuitsData.length,
      season: parseInt(year),
      circuits: circuitsData.map((row) => formatCircuit(row.circuit)),
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
