import { NextResponse } from "next/server"
import { apiNotFound, apiResponse, formatCircuit } from "@/lib/utils"
import { db } from "@/db"
import { eq } from "drizzle-orm"
import { circuits } from "@/db/migrations/schema"

export const revalidate = 600

export async function GET(request: Request, context: any) {
  try {
    const { circuitId } = await context.params
    const limit = 1

    const circuitData = await db
      .select()
      .from(circuits)
      .where(eq(circuits.circuitId, circuitId))
      .limit(limit)

    if (circuitData.length === 0) {
      return apiNotFound(
        request,
        "No Circuit found for this id, try with other one."
      )
    }

    const formattedCircuit = circuitData.map(formatCircuit)

    return apiResponse(request, {
      total: formattedCircuit.length,
      circuit: formattedCircuit,
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
