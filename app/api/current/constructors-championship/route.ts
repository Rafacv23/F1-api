import { NextResponse } from "next/server"
import { CURRENT_YEAR } from "@/lib/constants"
import {
  apiNotFound,
  apiResponse,
  formatStandingTeam,
  getLimitAndOffset,
} from "@/lib/utils"
import { constructorsClassifications, teams } from "@/db/migrations/schema"
import { db } from "@/db"
import { asc, eq } from "drizzle-orm"

export const revalidate = 600

export async function GET(request: Request) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)
  try {
    const year = CURRENT_YEAR
    const teamStandingsData = await db
      .select()
      .from(constructorsClassifications)
      .innerJoin(teams, eq(teams.teamId, constructorsClassifications.teamId))
      .where(eq(constructorsClassifications.championshipId, `f1_${year}`))
      .orderBy(asc(constructorsClassifications.position))
      .limit(limit)
      .offset(offset)

    if (teamStandingsData.length === 0) {
      return apiNotFound(
        request,
        "No constructors championship found for this year. Try with other one."
      )
    }

    const processedData = teamStandingsData.map((team) => {
      // Standings omit teamId from the nested team (it's on the row).
      const { teamId: _, ...teamInfo } = formatStandingTeam(team.Teams)
      return {
        classificationId: team.Constructors_Classifications.classificationId,
        teamId: team.Constructors_Classifications.teamId,
        points: team.Constructors_Classifications.points,
        position: team.Constructors_Classifications.position,
        wins: team.Constructors_Classifications.wins ?? 0,
        team: teamInfo,
      }
    })

    return apiResponse(request, {
      limit,
      offset,
      total: processedData.length,
      season: year,
      championshipId: `f1_${year}`,
      constructors_championship: processedData,
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
