// Update task: scrape one session, validate it and insert/overwrite it in one transaction.
// Usage: npm run scrap -- --year 2026 --round 22 --session race [--slug qatar]
//        npm run scrap -- --year 2026 --session drivers_championship
// Sessions: fp1, fp2, fp3, qualy, sprint_qualy, sprint_race, race,
//           drivers_championship, constructors_championship.
// Env: TURSO_DATABASE_URL / TURSO_AUTH_TOKEN_WRITER (see lib/turso.js), SCRAPE_BASE_URL (tests).
import { chromium } from "playwright"
import { parseArgs } from "node:util"
import { clientWriter } from "../turso.js"
import { scrapePractice } from "./fp.js"
import { scrapeQualy } from "./qualy.js"
import { scrapeSprintQualy, scrapeSprintRace } from "./sprint.js"
import { scrapeRace } from "./race.js"
import { scrapeDriversChampionship, scrapeConstructorsChampionship } from "./championships.js"
import { sessionErrors } from "./validate.js"

const BASE_URL = process.env.SCRAPE_BASE_URL || "https://www.bbc.com/sport/formula1"
const CHAMPIONSHIPS = new Set(["drivers_championship", "constructors_championship"])
const PRACTICE_TABLES = { fp1: "FP1", fp2: "FP2", fp3: "FP3" }
// BBC keeps every session in a hidden tab: the hash selects (and shows) the right one.
const TAB = {
  fp1: "Practice",
  fp2: "Practice",
  fp3: "Practice",
  qualy: "Qualifying",
  sprint_qualy: "SprintQualifying",
  sprint_race: "Sprint",
  race: "Race",
  drivers_championship: "Drivers",
  constructors_championship: "Constructors",
}

const { values: args } = parseArgs({
  options: {
    year: { type: "string" },
    round: { type: "string" },
    session: { type: "string", default: "race" },
    slug: { type: "string" }, // BBC slug when it doesn't match the Race_ID, e.g. "sao-paulo"
  },
})

const session = args.session.replaceAll("-", "_")

const knownIds = async (table, column, ids) => {
  const unique = [...new Set(ids.filter(Boolean))]
  if (!unique.length) return new Set()
  const result = await clientWriter.execute({
    sql: `SELECT ${column} FROM ${table} WHERE ${column} IN (${unique.map(() => "?").join(",")})`,
    args: unique,
  })
  return new Set(result.rows.map((row) => row[column]))
}

const scrape = async (page) => {
  switch (session) {
    case "fp1":
    case "fp2":
    case "fp3":
      return scrapePractice(page, session)
    case "qualy":
      return scrapeQualy(page)
    case "sprint_qualy":
      return scrapeSprintQualy(page)
    case "sprint_race":
      return scrapeSprintRace(page)
    case "race":
      return scrapeRace(page)
    case "drivers_championship":
      return scrapeDriversChampionship(page)
    case "constructors_championship":
      return scrapeConstructorsChampionship(page)
    default:
      throw new Error(`unsupported session: ${args.session}`)
  }
}

const insert = async (raceId, championshipId, data) => {
  if (PRACTICE_TABLES[session]) {
    const table = PRACTICE_TABLES[session]
    await clientWriter.batch(
      [
        { sql: `DELETE FROM ${table} WHERE Race_ID = ?`, args: [raceId] },
        ...data.map((row) => ({
          sql: `INSERT INTO ${table} (Driver_ID, Race_ID, Team_ID, Time) VALUES (?, ?, ?, ?)`,
          args: [row.Driver_ID, raceId, row.Team_ID, row.Time],
        })),
      ],
      "write",
    )
    return `${raceId}: ${data.length} ${session} results written`
  }

  if (session === "qualy") {
    await clientWriter.batch(
      [
        { sql: "DELETE FROM Classifications WHERE Race_ID = ?", args: [raceId] },
        ...data.map((row) => ({
          sql: `INSERT INTO Classifications (Driver_ID, Race_ID, Team_ID, Q1, Grid_Position, Q2, Q3)
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
          args: [row.Driver_ID, raceId, row.Team_ID, row.Q1, row.Grid_Position, row.Q2, row.Q3],
        })),
      ],
      "write",
    )
    return `${raceId}: ${data.length} qualifying results written`
  }

  if (session === "sprint_qualy") {
    await clientWriter.batch(
      [
        { sql: "DELETE FROM Sprint_Qualy WHERE Race_ID = ?", args: [raceId] },
        ...data.map((row) => ({
          sql: `INSERT INTO Sprint_Qualy (Driver_ID, Race_ID, Team_ID, Grid_Position, SQ1, SQ2, SQ3)
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
          args: [row.Driver_ID, raceId, row.Team_ID, row.Grid_Position, row.SQ1, row.SQ2, row.SQ3],
        })),
      ],
      "write",
    )
    return `${raceId}: ${data.length} sprint qualifying results written`
  }

  if (session === "sprint_race") {
    await clientWriter.batch(
      [
        { sql: "DELETE FROM Sprint_Race WHERE Race_ID = ?", args: [raceId] },
        ...data.map((row) => ({
          sql: `INSERT INTO Sprint_Race (Driver_ID, Race_ID, Team_ID, Finishing_Position, Grid_Position, Laps, Race_Time, Points_Obtained)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            row.Driver_ID,
            raceId,
            row.Team_ID,
            row.Finishing_Position,
            row.Grid_Position,
            row.Laps,
            row.Race_Time,
            row.Points_Obtained,
          ],
        })),
      ],
      "write",
    )
    return `${raceId}: ${data.length} sprint results written`
  }

  if (session === "race") {
    const { results, fastestLap } = data
    await clientWriter.batch(
      [
        { sql: "DELETE FROM Results WHERE Race_ID = ?", args: [raceId] },
        ...results.map((row) => ({
          sql: `INSERT INTO Results (Race_ID, Driver_ID, Team_ID, Finishing_Position, Grid_Position, Race_Time, Points_Obtained, fast_lap)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            raceId,
            row.Driver_ID,
            row.Team_ID,
            row.Finishing_Position,
            row.Grid_Position,
            row.Race_Time,
            row.Points_Obtained,
            row.fast_lap,
          ],
        })),
        {
          sql: `UPDATE Races SET Winner_ID = ?, Team_Winner_ID = ?, fast_lap = ?, fast_lap_driver_id = ?, fast_lap_team_id = ?
                WHERE Race_ID = ?`,
          args: [results[0].Driver_ID, results[0].Team_ID, fastestLap.lapTime, fastestLap.driverId, fastestLap.teamId, raceId],
        },
      ],
      "write",
    )
    return `${raceId}: ${results.length} results written`
  }

  // Championships only overwrite the classification rows created in the annual setup.
  const table = session === "drivers_championship" ? "Driver_Classifications" : "Constructors_Classifications"
  const column = session === "drivers_championship" ? "Driver_ID" : "Team_ID"
  const existing = await clientWriter.execute({
    sql: `SELECT ${column} FROM ${table} WHERE Championship_ID = ?`,
    args: [championshipId],
  })
  const present = new Set(existing.rows.map((row) => row[column]))
  const missing = data.filter((row) => !present.has(row[column])).map((row) => row[column])
  if (missing.length) {
    throw new Error(`no ${table} row for ${missing.join(", ")} in ${championshipId}`)
  }

  await clientWriter.batch(
    data.map((row) => ({
      sql: `UPDATE ${table} SET Points = ?, Position = ?, wins = ? WHERE Championship_ID = ? AND ${column} = ?`,
      args: [row.Points, row.Position, row.wins, championshipId, row[column]],
    })),
    "write",
  )
  return `${championshipId}: ${data.length} ${session === "drivers_championship" ? "driver" : "constructor"} standings rows written`
}

const main = async () => {
  if (!args.year) throw new Error("--year is required")
  if (!CHAMPIONSHIPS.has(session) && !args.round) throw new Error("--round is required for session results")

  let raceId = null
  let championshipId = `f1_${args.year}`
  if (CHAMPIONSHIPS.has(session)) {
    const championship = (
      await clientWriter.execute({
        sql: "SELECT Championship_ID FROM Championships WHERE Championship_ID = ?",
        args: [championshipId],
      })
    ).rows[0]
    if (!championship) throw new Error(`no championship ${championshipId}`)
  } else {
    const race = (
      await clientWriter.execute({
        sql: "SELECT Race_ID FROM Races JOIN Championships USING (Championship_ID) WHERE Year = ? AND Round = ?",
        args: [args.year, args.round],
      })
    ).rows[0]
    if (!race) throw new Error(`no race for ${args.year} round ${args.round}`)
    raceId = race.Race_ID
  }

  const slug = args.slug ?? raceId?.replace(`_${args.year}`, "").replaceAll("_", "-")
  const url = CHAMPIONSHIPS.has(session)
    ? `${BASE_URL}/standings#${TAB[session]}`
    : `${BASE_URL}/${args.year}/${slug}-grand-prix/results#${TAB[session]}`

  const browser = await chromium.launch({ headless: true })
  let data
  try {
    const page = await browser.newPage()
    await page.goto(url)
    data = await scrape(page)
  } finally {
    await browser.close()
  }

  const rows = session === "race" ? data.results : data
  const errors = sessionErrors(session, data, {
    drivers: await knownIds(
      "Drivers",
      "Driver_ID",
      rows.map((row) => row.Driver_ID ?? ""),
    ),
    teams: await knownIds(
      "Teams",
      "Team_ID",
      rows.map((row) => row.Team_ID ?? ""),
    ),
  })
  if (errors.length) throw new Error(`validation failed for ${raceId ?? championshipId}:\n  ${errors.join("\n  ")}`)

  console.log(await insert(raceId, championshipId, data))
}

main()
  .catch((error) => {
    console.error(error.message ?? error)
    process.exitCode = 1
  })
  .finally(() => clientWriter.close())
