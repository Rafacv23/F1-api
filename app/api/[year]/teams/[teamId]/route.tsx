import { NextResponse } from "next/server"
import { SITE_NAME } from "@/lib/constants"
import { apiNotFound } from "@/lib/utils"
import { BaseApiResponse } from "@/lib/definitions"
import { db } from "@/db"
import { eq, InferModel } from "drizzle-orm"
import { teams } from "@/db/migrations/schema"

export const revalidate = 600

interface ApiResponse extends BaseApiResponse {
  season: number | string
  team: InferModel<typeof teams>[]
}

export async function GET(
  request: Request,
  context: { params: Promise<{ year: string; teamId: string }> }
) {
  try {
    const { year, teamId } = await context.params

    const teamData = await db
      .select()
      .from(teams)
      .where(eq(teams.teamId, teamId))
      .limit(1)

    if (teamData.length === 0 || !Number(year)) {
      return apiNotFound(
        request,
        "No teams found for this year, try with other one."
      )
    }

    // Procesamos los datos
    const processedData = teamData.map((row) => {
      return {
        teamId: row.teamId,
        teamName: row.teamName,
        teamNationality: row.teamNationality,
        firstAppeareance: row.firstAppeareance,
        constructorsChampionships: row.constructorsChampionships,
        driversChampionships: row.driversChampionships,
        url: row.url,
      }
    })

    const response: ApiResponse = {
      api: SITE_NAME,
      url: request.url,
      total: processedData.length,
      season: parseInt(year),
      team: processedData,
    }

    return NextResponse.json(response, {
      headers: {
        "Cache-Control": "public, max-age=600, stale-while-revalidate=60",
      },
      status: 200,
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
