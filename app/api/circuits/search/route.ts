import { NextResponse } from "next/server"
import {
  apiNotFound,
  apiResponse,
  formatCircuit,
  getLimitAndOffset,
} from "@/lib/utils"
import { db } from "@/db"
import { circuits } from "@/db/migrations/schema"
import { or, like } from "drizzle-orm"

export const revalidate = 600

export async function GET(request: Request) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)
  const query = queryParams.get("q") ?? ""
  try {
    const circuitsData = await db
      .select()
      .from(circuits)
      .where(
        or(
          like(circuits.circuitName, `%${query}%`),
          like(circuits.city, `%${query}%`),
          like(circuits.country, `%${query}%`)
        )
      )
      .limit(limit)
      .offset(offset)

    if (circuitsData.length === 0) {
      return apiNotFound(request, "No circuits found.")
    }

    const formattedCircuits = circuitsData.map(formatCircuit)

    return apiResponse(request, {
      limit,
      offset,
      query,
      total: formattedCircuits.length,
      circuits: formattedCircuits,
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
