import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { format } from "date-fns"
import { toZonedTime } from "date-fns-tz"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// return error message when the api not found any result.

import { NextResponse } from "next/server"
import { CURRENT_YEAR, SITE_URL } from "@/lib/constants"
import type { InferSelectModel } from "drizzle-orm"
import type { circuits, drivers, races, teams } from "@/db/migrations/schema"

export type DriverRow = InferSelectModel<typeof drivers>
export type TeamRow = InferSelectModel<typeof teams>
export type CircuitRow = InferSelectModel<typeof circuits>
export type RaceRow = InferSelectModel<typeof races>

export function formatDriver(driver: DriverRow) {
  return {
    driverId: driver.driverId,
    name: driver.name,
    surname: driver.surname,
    nationality: driver.nationality,
    birthday: driver.birthday,
    number: driver.number,
    shortName: driver.shortName,
    url: driver.url,
    image: getDriverImageUrl(driver.driverId),
  }
}

// Drivers with a photo in F1's 2024Drivers CDN folder (checked against every
// Driver_ID in the DB). Everyone else gets F1's silhouette. The list is closed on
// purpose: "verstappen" (Jos) or "duncan_hamilton" would otherwise get a
// current driver's photo.
// ponytail: hand-kept list, swap for an Image column on Drivers if it grows.
const DRIVER_PHOTOS: Record<string, string> = {
  max_verstappen: "verstappen",
  kevin_magnussen: "magnussen",
  ...Object.fromEntries(
    "albon alonso bearman bottas colapinto gasly hamilton hulkenberg lawson leclerc magnussen norris ocon perez piastri ricciardo russell sainz sargeant stroll tsunoda zhou"
      .split(" ")
      .map((id) => [id, id])
  ),
}

export function getDriverImageUrl(driverId: string) {
  const photo = DRIVER_PHOTOS[driverId] ?? "fallback"
  return `https://media.formula1.com/d_driver_fallback_image.png/content/dam/fom-website/drivers/2024Drivers/${photo}.jpg.img.1920.medium.jpg`
}

export function formatTeam(team: TeamRow) {
  return {
    teamId: team.teamId,
    teamName: team.teamName,
    teamNationality: team.teamNationality,
    firstAppearance: team.firstAppeareance,
    constructorsChampionships: team.constructorsChampionships,
    driversChampionships: team.driversChampionships,
    url: team.url,
  }
}

export function formatCircuit(circuit: CircuitRow) {
  return {
    circuitId: circuit.circuitId,
    circuitName: circuit.circuitName,
    country: circuit.country,
    city: circuit.city,
    circuitLength: circuit.circuitLength,
    lapRecord: circuit.lapRecord,
    firstParticipationYear: circuit.firstParticipationYear,
    numberOfCorners: circuit.numberOfCorners,
    fastestLapDriverId: circuit.fastestLapDriverId,
    fastestLapTeamId: circuit.fastestLapTeamId,
    fastestLapYear: circuit.fastestLapYear,
    url: circuit.url,
  }
}

const km = (length: number | null) => (length == null ? null : `${length}km`)

// Circuit embedded in a race or session: length with "km", `corners`.
export function formatRaceCircuit(circuit: CircuitRow) {
  return {
    circuitId: circuit.circuitId,
    circuitName: circuit.circuitName,
    country: circuit.country,
    city: circuit.city,
    circuitLength: km(circuit.circuitLength),
    lapRecord: circuit.lapRecord,
    firstParticipationYear: circuit.firstParticipationYear,
    corners: circuit.numberOfCorners,
    fastestLapDriverId: circuit.fastestLapDriverId,
    fastestLapTeamId: circuit.fastestLapTeamId,
    fastestLapYear: circuit.fastestLapYear,
    url: circuit.url,
  }
}

// The per-route key orders below are public output (snapshotted): keep them.

// Circuit in race and sprint results.
export function formatResultCircuit(circuit: CircuitRow) {
  return {
    circuitId: circuit.circuitId,
    circuitName: circuit.circuitName,
    country: circuit.country,
    city: circuit.city,
    circuitLength: km(circuit.circuitLength),
    corners: circuit.numberOfCorners,
    firstParticipationYear: circuit.firstParticipationYear,
    lapRecord: circuit.lapRecord,
    fastestLapDriverId: circuit.fastestLapDriverId,
    fastestLapTeamId: circuit.fastestLapTeamId,
    fastestLapYear: circuit.fastestLapYear,
    url: circuit.url,
  }
}

// Driver in race and qualy results.
export function formatResultDriver(driver: DriverRow) {
  return {
    driverId: driver.driverId,
    number: driver.number,
    shortName: driver.shortName,
    url: driver.url,
    name: driver.name,
    surname: driver.surname,
    nationality: driver.nationality,
    birthday: driver.birthday,
  }
}

// Driver in fp1/fp2/fp3 results.
export function formatPracticeDriver(driver: DriverRow) {
  return {
    driverId: driver.driverId,
    name: driver.name,
    surname: driver.surname,
    nationality: driver.nationality,
    number: driver.number,
    shortName: driver.shortName,
    birthday: driver.birthday,
    url: driver.url,
  }
}

// Driver in sprint qualy/race results.
export function formatSprintDriver(driver: DriverRow) {
  return {
    driverId: driver.driverId,
    number: driver.number,
    name: driver.name,
    surname: driver.surname,
    shortName: driver.shortName,
    url: driver.url,
    nationality: driver.nationality,
    birthday: driver.birthday,
  }
}

// Team in race, qualy and practice results.
export function formatResultTeam(team: TeamRow) {
  return {
    teamId: team.teamId,
    teamName: team.teamName,
    nationality: team.teamNationality,
    firstAppearance: team.firstAppeareance,
    constructorsChampionships: team.constructorsChampionships,
    driversChampionships: team.driversChampionships,
    url: team.url,
  }
}

// Team in drivers/constructors championship standings.
export function formatStandingTeam(team: TeamRow) {
  return {
    teamId: team.teamId,
    teamName: team.teamName,
    country: team.teamNationality,
    firstAppearance: team.firstAppeareance,
    constructorsChampionships: team.constructorsChampionships,
    driversChampionships: team.driversChampionships,
    url: team.url,
  }
}

export function formatRace(
  race: {
    Races: RaceRow
    Circuits: CircuitRow
    Drivers?: DriverRow | null
    Teams?: TeamRow | null
  },
  timezone: string | null = null
) {
  return {
    raceId: race.Races.raceId,
    championshipId: race.Races.championshipId,
    raceName: race.Races.raceName,
    schedule: {
      race: convertToTimezone(
        race.Races.raceDate,
        race.Races.raceTime,
        timezone
      ),
      qualy: convertToTimezone(
        race.Races.qualyDate,
        race.Races.qualyTime,
        timezone
      ),
      fp1: convertToTimezone(race.Races.fp1Date, race.Races.fp1Time, timezone),
      fp2: convertToTimezone(race.Races.fp2Date, race.Races.fp2Time, timezone),
      fp3: convertToTimezone(race.Races.fp3Date, race.Races.fp3Time, timezone),
      sprintQualy: convertToTimezone(
        race.Races.sprintQualyDate,
        race.Races.sprintQualyTime,
        timezone
      ),
      sprintRace: convertToTimezone(
        race.Races.sprintRaceDate,
        race.Races.sprintRaceTime,
        timezone
      ),
    },
    laps: race.Races.laps,
    round: race.Races.round,
    url: race.Races.url,
    fast_lap: {
      fast_lap: race.Races.fastLap,
      fast_lap_driver_id: race.Races.fastLapDriverId,
      fast_lap_team_id: race.Races.fastLapTeamId,
    },
    circuit: formatRaceCircuit(race.Circuits),
    winner: race.Drivers?.driverId
      ? {
          driverId: race.Drivers.driverId,
          name: race.Drivers.name,
          surname: race.Drivers.surname,
          country: race.Drivers.nationality,
          birthday: race.Drivers.birthday,
          number: race.Drivers.number,
          shortName: race.Drivers.shortName,
          url: race.Drivers.url,
        }
      : null,
    teamWinner: race.Teams?.teamId
      ? {
          teamId: race.Teams.teamId,
          teamName: race.Teams.teamName,
          country: race.Teams.teamNationality,
          firstAppearance: race.Teams.firstAppeareance,
          constructorsChampionships: race.Teams.constructorsChampionships,
          driversChampionships: race.Teams.driversChampionships,
          url: race.Teams.url,
        }
      : null,
  }
}

// Data that can still change (current/* and the season in progress) gets a short
// CDN cache; closed seasons and global resources are cached for days.
const SHORT_CACHE =
  "public, max-age=30, s-maxage=120, stale-while-revalidate=600, stale-if-error=86400"
const LONG_CACHE =
  "public, max-age=3600, s-maxage=604800, stale-while-revalidate=86400, stale-if-error=604800"

// Tag on live responses so POST /api/purge can invalidate them on Vercel's CDN.
export const LIVE_CACHE_TAG = "live"

function cacheHeadersFor(pathname: string): Record<string, string> {
  const [, , segment] = pathname.split("/") // ["", "api", segment, ...]
  const live = segment === "current" || Number(segment) >= CURRENT_YEAR
  return live
    ? { "Cache-Control": SHORT_CACHE, "Vercel-Cache-Tag": LIVE_CACHE_TAG }
    : { "Cache-Control": LONG_CACHE }
}

// Positions are stored as integers, plus a few text markers ("NC", "-",
// "not available") for cars without a classified position: those become null.
// Numeric strings are coerced so a text-typed row never hides a real position.
export const toPosition = (value: unknown) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : null
  if (typeof value === "string" && /^\d+$/.test(value.trim()))
    return Number(value)
  return null
}

export function apiResponse(request: Request, body: Record<string, unknown>) {
  return NextResponse.json(
    {
      api: SITE_URL,
      url: request.url,
      ...body,
    },
    {
      headers: cacheHeadersFor(new URL(request.url).pathname),
      status: 200,
    }
  )
}

export function apiNotFound(request: Request, message: string) {
  return NextResponse.json(
    {
      api: SITE_URL,
      url: request.url,
      message: message,
      status: 404,
    },
    {
      headers: cacheHeadersFor(new URL(request.url).pathname),
      status: 404,
    }
  )
}

export function copyUrlToClipboard(url: string) {
  const destination = SITE_URL + "/" + url
  navigator.clipboard.writeText(destination)
}

export function getYear(): number {
  const year = new Date().getFullYear()
  return year
}

export function getDay(): string {
  const today = new Date().toISOString().split("T")[0] // Fecha actual en formato YYYY-MM-DD
  return today
}

export const getLimitAndOffset = (queryParams: URLSearchParams) => {
  const rawLimit = parseInt(queryParams.get("limit") || "30", 10)
  const rawOffset = parseInt(queryParams.get("offset") || "0", 10)

  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(rawLimit, 1), 100)
    : 30
  const offset = Number.isFinite(rawOffset)
    ? Math.min(Math.max(rawOffset, 0), 10_000)
    : 0

  return { limit, offset }
}

export function convertToTimezone(
  date: string | null,
  time: string | null,
  timezone: string | null
) {
  if (!date || !time || !timezone) return { date, time }

  try {
    const isoString = `${date}T${time}` // UTC time
    const zoned = toZonedTime(isoString, timezone)

    return {
      date: format(zoned, "yyyy-MM-dd"),
      time: format(zoned, "HH:mm:ss"),
    }
  } catch (e) {
    return { date, time } // fallback to original on error
  }
}
