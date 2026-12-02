import { NextResponse } from "next/server"
import { SITE_NAME } from "@/lib/constants"
import {
  apiNotFound,
  apiResponse,
  formatTeam,
  getLimitAndOffset,
} from "@/lib/utils"
import { db } from "@/db"
import { constructorsClassifications, teams } from "@/db/migrations/schema"
import { asc, eq } from "drizzle-orm"

export const revalidate = 600

export async function GET(request: Request, context: any) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)
  try {
    const { year } = context.params

    const teamsData = await db
      .select({ team: teams })
      .from(teams)
      .innerJoin(
        constructorsClassifications,
        eq(teams.teamId, constructorsClassifications.teamId)
      )
      .where(eq(constructorsClassifications.championshipId, `f1_${year}`))
      .orderBy(asc(constructorsClassifications.position))
      .limit(limit)
      .offset(offset)

    if (teamsData.length === 0) {
      return apiNotFound(
        request,
        "No teams found for this year, try with other one."
      )
    }

    return apiResponse(request, {
      api: SITE_NAME, // legacy value kept for output compatibility
      limit,
      offset,
      total: teamsData.length,
      season: parseInt(year),
      championshipId: `f1_${year}`,
      teams: teamsData.map((row) => formatTeam(row.team)),
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
