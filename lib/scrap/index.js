// Update task: scrape one session, validate it and insert/overwrite it in one transaction.
// Without --year it reads the calendar and scrapes whatever is due (cron mode).
// Usage: npm run scrap -- --year 2026 --round 22 --session race [--slug qatar]
//        npm run scrap -- --year 2026 --session drivers_championship
//        npm run scrap
// Sessions: fp1, fp2, fp3, qualy, sprint_qualy, sprint_race, race,
//           drivers_championship, constructors_championship.
// Env: TURSO_DATABASE_URL / TURSO_AUTH_TOKEN_WRITER (see lib/turso.js),
//      PURGE_URL / PURGE_SECRET (cache purge after every insert; skip if no URL),
//      SCRAPE_BASE_URL (tests), SCRAPE_NOW (simulated clock, ISO instant).
import { chromium } from "playwright"
import { parseArgs } from "node:util"
import { clientWriter } from "../turso.js"
import { scrapePractice } from "./fp.js"
import { scrapeQualy } from "./qualy.js"
import { scrapeSprintQualy, scrapeSprintRace } from "./sprint.js"
import { scrapeRace } from "./race.js"
import { scrapeDriversChampionship, scrapeConstructorsChampionship } from "./championships.js"
import { sessionErrors } from "./validate.js"
import { selectSessions } from "./schedule.js"
import { purgeCache } from "./purge.js"

const BASE_URL = process.env.SCRAPE_BASE_URL || "https://www.bbc.com/sport/formula1"
const CHAMPIONSHIPS = new Set(["drivers_championship", "constructors_championship"])
const PRACTICE_TABLES = { fp1: "FP1", fp2: "FP2", fp3: "FP3" }
const RESULT_TABLES = {
  ...PRACTICE_TABLES,
  qualy: "Classifications",
  sprint_qualy: "Sprint_Qualy",
  sprint_race: "Sprint_Race",
  race: "Results",
}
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
    session: { type: "string" },
    slug: { type: "string" }, // BBC slug when it doesn't match the Race_ID, e.g. "sao-paulo"
  },
})

const knownIds = async (table, column, ids) => {
  const unique = [...new Set(ids.filter(Boolean))]
  if (!unique.length) return new Set()
  const result = await clientWriter.execute({
    sql: `SELECT ${column} FROM ${table} WHERE ${column} IN (${unique.map(() => "?").join(",")})`,
    args: unique,
  })
  return new Set(result.rows.map((row) => row[column]))
}

const scrape = async (page, session) => {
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
      throw new Error(`unsupported session: ${session}`)
  }
}

// Replaces every row of one race table in a single transaction.
const replaceRows = (table, raceId, columns, rows, toArgs, extra = []) =>
  clientWriter.batch(
    [
      { sql: `DELETE FROM ${table} WHERE Race_ID = ?`, args: [raceId] },
      ...rows.map((row) => ({
        sql: `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
        args: toArgs(row),
      })),
      ...extra,
    ],
    "write",
  )

const writeSession = async (raceId, data, session) => {
  if (PRACTICE_TABLES[session]) {
    const table = PRACTICE_TABLES[session]
    await replaceRows(table, raceId, ["Driver_ID", "Race_ID", "Team_ID", "Time"], data, (row) => [
      row.Driver_ID,
      raceId,
      row.Team_ID,
      row.Time,
    ])
    return `${raceId}: ${data.length} ${session} results written`
  }

  if (session === "qualy") {
    await replaceRows(
      "Classifications",
      raceId,
      ["Driver_ID", "Race_ID", "Team_ID", "Q1", "Grid_Position", "Q2", "Q3"],
      data,
      (row) => [row.Driver_ID, raceId, row.Team_ID, row.Q1, row.Grid_Position, row.Q2, row.Q3],
    )
    return `${raceId}: ${data.length} qualifying results written`
  }

  if (session === "sprint_qualy") {
    await replaceRows(
      "Sprint_Qualy",
      raceId,
      ["Driver_ID", "Race_ID", "Team_ID", "Grid_Position", "SQ1", "SQ2", "SQ3"],
      data,
      (row) => [row.Driver_ID, raceId, row.Team_ID, row.Grid_Position, row.SQ1, row.SQ2, row.SQ3],
    )
    return `${raceId}: ${data.length} sprint qualifying results written`
  }

  if (session === "sprint_race") {
    await replaceRows(
      "Sprint_Race",
      raceId,
      ["Driver_ID", "Race_ID", "Team_ID", "Finishing_Position", "Grid_Position", "Laps", "Race_Time", "Points_Obtained"],
      data,
      (row) => [
        row.Driver_ID,
        raceId,
        row.Team_ID,
        row.Finishing_Position,
        row.Grid_Position,
        row.Laps,
        row.Race_Time,
        row.Points_Obtained,
      ],
    )
    return `${raceId}: ${data.length} sprint results written`
  }

  if (session === "race") {
    const { results, fastestLap } = data
    await replaceRows(
      "Results",
      raceId,
      ["Race_ID", "Driver_ID", "Team_ID", "Finishing_Position", "Grid_Position", "Race_Time", "Points_Obtained", "fast_lap"],
      results,
      (row) => [
        raceId,
        row.Driver_ID,
        row.Team_ID,
        row.Finishing_Position,
        row.Grid_Position,
        row.Race_Time,
        row.Points_Obtained,
        row.fast_lap,
      ],
      [
        {
          sql: `UPDATE Races SET Winner_ID = ?, Team_Winner_ID = ?, fast_lap = ?, fast_lap_driver_id = ?, fast_lap_team_id = ?
                WHERE Race_ID = ?`,
          args: [results[0].Driver_ID, results[0].Team_ID, fastestLap.lapTime, fastestLap.driverId, fastestLap.teamId, raceId],
        },
      ],
    )
    return `${raceId}: ${results.length} results written`
  }

  throw new Error(`unsupported session: ${session}`)
}

// Championships only overwrite the classification rows created in the annual setup.
const writeChampionship = async (championshipId, data, session) => {
  const drivers = session === "drivers_championship"
  const table = drivers ? "Driver_Classifications" : "Constructors_Classifications"
  const column = drivers ? "Driver_ID" : "Team_ID"

  const existing = await clientWriter.execute({
    sql: `SELECT ${column} FROM ${table} WHERE Championship_ID = ?`,
    args: [championshipId],
  })
  const present = new Set(existing.rows.map((row) => row[column]))
  const missing = data.filter((row) => !present.has(row[column])).map((row) => row[column])
  if (missing.length) {
    throw new Error(`no ${table} row for ${missing.join(", ")} in ${championshipId}`)
  }
  if (present.size !== data.length) {
    throw new Error(`${table} has ${present.size} rows but ${data.length} standings rows were scraped`)
  }

  await clientWriter.batch(
    data.map((row) => ({
      sql: `UPDATE ${table} SET Points = ?, Position = ?, wins = ? WHERE Championship_ID = ? AND ${column} = ?`,
      args: [row.Points, row.Position, row.wins, championshipId, row[column]],
    })),
    "write",
  )
  return `${championshipId}: ${data.length} ${drivers ? "driver" : "constructor"} standings rows written`
}

// Scrapes, validates and writes exactly one session.
const runOne = async ({ year, round, session, slug: givenSlug }) => {
  if (!year) throw new Error("--year is required")
  if (!CHAMPIONSHIPS.has(session) && !round) throw new Error("--round is required for session results")

  let raceId = null
  const championshipId = `f1_${year}`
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
        args: [year, round],
      })
    ).rows[0]
    if (!race) throw new Error(`no race for ${year} round ${round}`)
    raceId = race.Race_ID
  }

  const slug = givenSlug ?? raceId?.replace(`_${year}`, "").replaceAll("_", "-")
  const url = CHAMPIONSHIPS.has(session)
    ? `${BASE_URL}/standings#${TAB[session]}`
    : `${BASE_URL}/${year}/${slug}-grand-prix/results#${TAB[session]}`

  const browser = await chromium.launch({ headless: true })
  let data
  try {
    const page = await browser.newPage()
    await page.goto(url)
    data = await scrape(page, session)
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

  console.log(
    CHAMPIONSHIPS.has(session)
      ? await writeChampionship(championshipId, data, session)
      : await writeSession(raceId, data, session),
  )
}

const loadCalendar = async () => {
  const result = await clientWriter.execute(`
    SELECT Race_ID, Round, Year,
           FP1_Date, FP1_Time, FP2_Date, FP2_Time, FP3_Date, FP3_Time,
           Qualy_Date, Qualy_Time, Sprint_Qualy_Date, Sprint_Qualy_Time,
           Sprint_Race_Date, Sprint_Race_Time, Race_Date, Race_Time
    FROM Races JOIN Championships USING (Championship_ID)
  `)
  return result.rows
}

const loadCompleted = async () =>
  Object.fromEntries(
    await Promise.all(
      Object.entries(RESULT_TABLES).map(async ([session, table]) => {
        const result = await clientWriter.execute(`SELECT DISTINCT Race_ID FROM ${table}`)
        return [session, new Set(result.rows.map((row) => row.Race_ID))]
      }),
    ),
  )

const main = async () => {
  // A purge failure is reported at the end but never stops the rest of the
  // pass: the data is already committed, and later sessions may still be due.
  const purgeFailures = []
  const purge = async () => {
    try {
      const purged = await purgeCache({ url: process.env.PURGE_URL, secret: process.env.PURGE_SECRET })
      if (purged) console.log("live cache purged")
    } catch (error) {
      const message = error.message ?? String(error)
      purgeFailures.push(message)
      console.error(message)
    }
  }
  const runAndPurge = async (item) => {
    await runOne(item)
    await purge()
  }

  if (!args.year) {
    if (args.round || args.session || args.slug) {
      throw new Error("--year is required with --round, --session or --slug")
    }
    const now = process.env.SCRAPE_NOW ? new Date(process.env.SCRAPE_NOW) : new Date()
    if (Number.isNaN(now.getTime())) throw new Error(`invalid SCRAPE_NOW: ${process.env.SCRAPE_NOW}`)
    const [races, completed] = await Promise.all([loadCalendar(), loadCompleted()])
    const due = selectSessions({ now, races, completed })
    if (!due.length) {
      console.log(`nothing due at ${now.toISOString()}`)
      return
    }
    for (const item of due) {
      console.log(`> ${item.session}${item.raceId ? ` ${item.raceId}` : ` ${item.year}`}`)
      await runAndPurge(item)
    }
  } else {
    await runAndPurge({
      year: args.year,
      round: args.round,
      session: (args.session ?? "race").replaceAll("-", "_"),
      slug: args.slug,
    })
  }

  if (purgeFailures.length) {
    throw new Error(`cache purge failed for ${purgeFailures.length} session(s)`)
  }
}

main()
  .catch((error) => {
    console.error(error.message ?? error)
    process.exitCode = 1
  })
  .finally(() => clientWriter.close())
