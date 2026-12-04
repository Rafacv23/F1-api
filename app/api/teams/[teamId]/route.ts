import { NextResponse } from "next/server"
import { apiNotFound, apiResponse, formatTeam } from "@/lib/utils"
import { db } from "@/db"
import { teams } from "@/db/migrations/schema"
import { eq } from "drizzle-orm"

export const revalidate = 600

export async function GET(request: Request, context: any) {
  try {
    const { teamId } = await context.params
    const limit = 1
    const teamData = await db
      .select()
      .from(teams)
      .where(eq(teams.teamId, teamId))
      .limit(limit)

    if (teamData.length === 0) {
      return apiNotFound(request, "No team found for this id, try with other.")
    }

    const formattedTeam = teamData.map(formatTeam)

    return apiResponse(request, {
      total: formattedTeam.length,
      team: formattedTeam,
    })
  } catch (error) {
    console.error("Error:", error)
    return NextResponse.json({ message: "Server error" }, { status: 500 })
  }
}
