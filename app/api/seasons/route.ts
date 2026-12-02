import { NextResponse } from "next/server"
import { apiNotFound, apiResponse, getLimitAndOffset } from "@/lib/utils"
import { db } from "@/db"
import { championships } from "@/db/migrations/schema"
import { desc } from "drizzle-orm"

export const revalidate = 600

export async function GET(request: Request) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)
  try {
    const seasonsData = await db
      .select()
      .from(championships)
      .limit(limit)
      .offset(offset)
      .orderBy(desc(championships.championshipId))

    if (seasonsData.length === 0) {
      return apiNotFound(request, "No seasons found.")
    }

    return apiResponse(request, {
      limit,
      offset,
      total: seasonsData.length,
      championships: seasonsData,
    })
  } catch (error) {
    console.error("Error:", error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
