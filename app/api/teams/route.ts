import { NextResponse } from "next/server"
import {
  apiNotFound,
  apiResponse,
  formatTeam,
  getLimitAndOffset,
} from "@/lib/utils"
import { db } from "@/db"
import { teams } from "@/db/migrations/schema"

export const revalidate = 600

export async function GET(request: Request) {
  const queryParams = new URL(request.url).searchParams
  const { limit, offset } = getLimitAndOffset(queryParams)
  try {
    const teamsData = await db
      .select()
      .from(teams)
      .limit(limit)
      .offset(offset)
      .orderBy(teams.teamId)

    // Verificar si se encontraron datos
    if (teamsData.length === 0) {
      return apiNotFound(request, "No teams found.")
    }

    const formattedTeams = teamsData.map(formatTeam)

    return apiResponse(request, {
      limit,
      offset,
      total: formattedTeams.length,
      teams: formattedTeams,
    })
  } catch (error) {
    console.error("Error:", error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
