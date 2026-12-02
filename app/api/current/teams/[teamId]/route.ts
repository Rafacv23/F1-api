import { NextResponse } from "next/server"
import { CURRENT_YEAR, SITE_NAME } from "@/lib/constants"
import { apiNotFound, apiResponse, formatTeam } from "@/lib/utils"
import { eq } from "drizzle-orm"
import { teams } from "@/db/migrations/schema"
import { db } from "@/db"

export const revalidate = 600

export async function GET(request: Request, context: any) {
  try {
    const year = CURRENT_YEAR
    const { teamId } = context.params
    const teamData = await db
      .select()
      .from(teams)
      .where(eq(teams.teamId, teamId))
      .limit(1)

    if (teamData.length === 0) {
      return apiNotFound(
        request,
        "No teams found for this year, try with other one."
      )
    }

    return apiResponse(request, {
      api: SITE_NAME, // legacy value kept for output compatibility
      total: teamData.length,
      season: year,
      team: teamData.map(formatTeam),
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
