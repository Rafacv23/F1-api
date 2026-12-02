import { test, expect } from "@playwright/test"
import { createClient, type Client } from "@libsql/client"
import { execFile } from "node:child_process"
import { createServer, type Server } from "node:http"
import { readFileSync, mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

// Seam 2: run the update task end to end against saved 2026 BBC pages served
// locally and a throwaway SQLite DB seeded with the 2026 calendar. No network, no Turso.
test.describe.configure({ mode: "serial" })

const fixtures = path.join(import.meta.dirname, "fixtures")
const read = (name: string) => readFileSync(path.join(fixtures, name), "utf8")
const load = (name: string) => JSON.parse(read(name))

const original = {
  qatar: read("qatar-2026-practice.html"),
  qualy: read("qatar-2026-qualy.html"),
  race: read("qatar-2026-race.html"),
  china: read("china-2026-sprint.html"),
  standings: read("standings-2026.html"),
}
const seed = read("seed-2026.sql")
const expected = {
  practice: load("qatar-2026-practice-expected.json"),
  qualy: load("qatar-2026-qualy-expected.json"),
  sprint: load("china-2026-sprint-expected.json"),
  standings: load("standings-2026-expected.json"),
}

let pages = { ...original }
let requests: string[] = []
let server: Server
let baseUrl: string
let dbUrl: string
let db: Client

test.beforeAll(async () => {
  server = createServer((req, res) => {
    requests.push(req.url ?? "")
    const html =
      req.url === "/2026/qatar-grand-prix/results"
        ? pages.qatar
        : req.url === "/2026/chinese-grand-prix/results"
          ? pages.china
          : req.url === "/standings"
            ? pages.standings
            : null
    if (html !== null) res.writeHead(200, { "content-type": "text/html" }).end(html)
    else res.writeHead(404).end()
  })
  await new Promise<void>((r) => server.listen(0, r))
  baseUrl = `http://localhost:${(server.address() as { port: number }).port}`
})

test.afterAll(() => server.close())

test.beforeEach(async () => {
  pages = { ...original }
  requests = []
  dbUrl = `file:${path.join(mkdtempSync(path.join(tmpdir(), "f1-update-")), "test.db")}`
  db = createClient({ url: dbUrl })
  await db.executeMultiple(seed)
})

test.afterEach(() => db.close())

const runTask = (args: string[], env: Record<string, string> = {}) =>
  new Promise<{ code: number; output: string }>((resolve) => {
    execFile(
      "node",
      ["lib/scrap/index.js", ...args],
      {
        env: {
          ...process.env,
          TURSO_DATABASE_URL: dbUrl,
          SCRAPE_BASE_URL: baseUrl,
          PURGE_URL: "",
          PURGE_SECRET: "",
          ...env,
        },
      },
      (err, stdout, stderr) =>
        resolve({ code: err ? (typeof err.code === "number" ? err.code : 1) : 0, output: stdout + stderr }),
    )
  })

const qatar = (session: string) => ["--year", "2026", "--round", "22", "--session", session]
const china = (session: string) => ["--year", "2026", "--round", "2", "--session", session]
const championship = (session: string) => ["--year", "2026", "--session", session]

// Edit one data row (0-based) of a table in a saved page.
const editRow = (page: string, label: string, rowIndex: number, edit: (row: string) => string) => {
  const start = page.indexOf(`aria-label="${label}"`)
  const end = page.indexOf("</table>", start)
  const rows = page.slice(start, end).split("</tr>")
  rows[rowIndex + 1] = edit(rows[rowIndex + 1])
  return page.slice(0, start) + rows.join("</tr>") + page.slice(end)
}
const dropLastRow = (page: string, label: string) => {
  const start = page.indexOf(`aria-label="${label}"`)
  const end = page.indexOf("</table>", start)
  const rows = page.slice(start, end).split("</tr>")
  rows[rows.length - 2] = ""
  return page.slice(0, start) + rows.join("</tr>") + page.slice(end)
}
// Overwrite the first (position) or last (points) shown cell of a row.
const setFirstShown = (row: string, to: string) => row.replace(/(aria-hidden="true">)[^<]*(<\/span>)/, `$1${to}$2`)
const setLastShown = (row: string, to: string) =>
  row.replace(/(aria-hidden="true">)[^<]*(<\/span>)(?![\s\S]*aria-hidden="true">)/, `$1${to}$2`)

const tableState = async (table: string, columns: string, key = "Race_ID = 'qatar_2026'") =>
  (
    await db.execute(
      `SELECT ${columns} FROM ${table} WHERE ${key} ORDER BY ${
        {
          Classifications: "Classification_ID",
          Driver_Classifications: "Classification_ID",
          Constructors_Classifications: "Classification_ID",
          Sprint_Qualy: "Sprint_Qualy_ID",
          Sprint_Race: "Sprint_Race_ID",
        }[table] ?? `${table}_ID`
      }`,
    )
  ).rows.map((row) => ({ ...row }))

test.describe("practice", () => {
  for (const session of ["fp1", "fp2", "fp3"]) {
    test(`inserts ${session} results and reruns are idempotent`, async () => {
      const first = await runTask(qatar(session))
      expect(first.code, first.output).toBe(0)
      const again = await runTask(qatar(session))
      expect(again.code, again.output).toBe(0)
      expect(await tableState(session.toUpperCase(), "Driver_ID, Team_ID, Time")).toEqual(expected.practice[session])
    })
  }

  test("rejects a gap in the positions and inserts nothing", async () => {
    pages.qatar = editRow(pages.qatar, "First Practice", 1, (row) => setFirstShown(row, "3"))
    const { code, output } = await runTask(qatar("fp1"))
    expect(code).toBe(1)
    expect(output).toMatch(/expected position 2, got 3/)
    expect(await tableState("FP1", "Driver_ID, Team_ID, Time")).toEqual([])
  })

  test("rejects an unknown driver and inserts nothing", async () => {
    pages.qatar = editRow(pages.qatar, "First Practice", 0, (row) => row.replace(">Kimi Antonelli<", ">Nobody Unknown<"))
    const { code, output } = await runTask(qatar("fp1"))
    expect(code).toBe(1)
    expect(output).toMatch(/unknown driver unknown/)
    expect(await tableState("FP1", "Driver_ID, Team_ID, Time")).toEqual([])
  })

  test("rejects a session with too few drivers", async () => {
    pages.qatar = dropLastRow(pages.qatar, "First Practice")
    const { code, output } = await runTask(qatar("fp1"))
    expect(code).toBe(1)
    expect(output).toMatch(/expected 22 drivers, got 21/)
    expect(await tableState("FP1", "Driver_ID, Team_ID, Time")).toEqual([])
  })
})

test.describe("qualifying", () => {
  test.beforeEach(() => {
    pages.qatar = original.qualy
  })

  test("inserts the qualifying classification without points and reruns are idempotent", async () => {
    const first = await runTask(qatar("qualy"))
    expect(first.code, first.output).toBe(0)
    const again = await runTask(qatar("qualy"))
    expect(again.code, again.output).toBe(0)
    expect(await tableState("Classifications", "Driver_ID, Team_ID, Q1, Q2, Q3, Grid_Position")).toEqual(expected.qualy)
  })

  test("rejects a gap in the positions and inserts nothing", async () => {
    pages.qatar = editRow(pages.qatar, "Qualification", 1, (row) => setFirstShown(row, "3"))
    const { code, output } = await runTask(qatar("qualy"))
    expect(code).toBe(1)
    expect(output).toMatch(/expected position 2, got 3/)
    expect(await tableState("Classifications", "Driver_ID, Team_ID, Q1, Q2, Q3, Grid_Position")).toEqual([])
  })

  test("rejects an unknown team and inserts nothing", async () => {
    pages.qatar = editRow(pages.qatar, "Qualification", 0, (row) => row.replaceAll(">Mercedes<", ">Brawn<"))
    const { code, output } = await runTask(qatar("qualy"))
    expect(code).toBe(1)
    expect(output).toMatch(/unknown team brawn/)
    expect(await tableState("Classifications", "Driver_ID, Team_ID, Q1, Q2, Q3, Grid_Position")).toEqual([])
  })
})

test.describe("sprint", () => {
  test("inserts sprint qualifying and the sprint race with sprint points", async () => {
    const qualy = await runTask(china("sprint-qualy"))
    expect(qualy.code, qualy.output).toBe(0)
    expect(await tableState("Sprint_Qualy", "Driver_ID, Team_ID, SQ1, SQ2, SQ3, Grid_Position", "Race_ID = 'chinese_2026'")).toEqual(
      expected.sprint.sprint_qualy,
    )

    const race = await runTask(china("sprint-race"))
    expect(race.code, race.output).toBe(0)
    expect(
      await tableState(
        "Sprint_Race",
        "Driver_ID, Team_ID, Finishing_Position, Grid_Position, Laps, Race_Time, Points_Obtained",
        "Race_ID = 'chinese_2026'",
      ),
    ).toEqual(expected.sprint.sprint_race)

    // Rerun both sessions: idempotent state.
    expect((await runTask(china("sprint-qualy"))).code).toBe(0)
    expect((await runTask(china("sprint-race"))).code).toBe(0)
    expect(await tableState("Sprint_Qualy", "Driver_ID, Team_ID, SQ1, SQ2, SQ3, Grid_Position", "Race_ID = 'chinese_2026'")).toEqual(
      expected.sprint.sprint_qualy,
    )
    expect(
      await tableState(
        "Sprint_Race",
        "Driver_ID, Team_ID, Finishing_Position, Grid_Position, Laps, Race_Time, Points_Obtained",
        "Race_ID = 'chinese_2026'",
      ),
    ).toEqual(expected.sprint.sprint_race)
  })

  test("rejects inconsistent sprint points and inserts nothing", async () => {
    pages.china = editRow(pages.china, "Sprint", 0, (row) => setLastShown(row, "9"))
    const { code, output } = await runTask(china("sprint_race"))
    expect(code).toBe(1)
    expect(output).toMatch(/expected 8 points, got 9/)
    expect(
      await tableState(
        "Sprint_Race",
        "Driver_ID, Team_ID, Finishing_Position, Grid_Position, Laps, Race_Time, Points_Obtained",
        "Race_ID = 'chinese_2026'",
      ),
    ).toEqual([])
  })

  test("rejects a gap in the sprint qualifying positions", async () => {
    pages.china = editRow(pages.china, "Sprint Qualifying", 1, (row) => setFirstShown(row, "3"))
    const { code, output } = await runTask(china("sprint_qualy"))
    expect(code).toBe(1)
    expect(output).toMatch(/expected position 2, got 3/)
    expect(await tableState("Sprint_Qualy", "Driver_ID, Team_ID, SQ1, SQ2, SQ3, Grid_Position", "Race_ID = 'chinese_2026'")).toEqual([])
  })

  test("rejects a sprint race with no grid positions", async () => {
    pages.china = pages.china.replace(/<section id="SprintQualifying"[\s\S]*?<\/section>/, "")
    const { code, output } = await runTask(china("sprint_race"))
    expect(code).toBe(1)
    expect(output).toMatch(/sprint grid positions are missing or not consecutive/)
    expect(
      await tableState(
        "Sprint_Race",
        "Driver_ID, Team_ID, Finishing_Position, Grid_Position, Laps, Race_Time, Points_Obtained",
        "Race_ID = 'chinese_2026'",
      ),
    ).toEqual([])
  })
})

test.describe("championships", () => {
  test("inserts the drivers championship standings and reruns are idempotent", async () => {
    const first = await runTask(championship("drivers_championship"))
    expect(first.code, first.output).toBe(0)
    const again = await runTask(championship("drivers_championship"))
    expect(again.code, again.output).toBe(0)
    expect(
      await tableState("Driver_Classifications", "Driver_ID, Points, Position, wins", "Championship_ID = 'f1_2026'"),
    ).toEqual(expected.standings.drivers)
  })

  test("inserts the constructors championship standings and reruns are idempotent", async () => {
    const first = await runTask(championship("constructors_championship"))
    expect(first.code, first.output).toBe(0)
    const again = await runTask(championship("constructors_championship"))
    expect(again.code, again.output).toBe(0)
    expect(
      await tableState(
        "Constructors_Classifications",
        "Team_ID, Points, Position, wins",
        "Championship_ID = 'f1_2026'",
      ),
    ).toEqual(expected.standings.constructors)
  })

  test("rejects a gap in the drivers positions and inserts nothing", async () => {
    pages.standings = editRow(
      pages.standings,
      "Formula 1 Drivers' Standings",
      1,
      (row) => setFirstShown(row, "3"),
    )
    const { code, output } = await runTask(championship("drivers_championship"))
    expect(code).toBe(1)
    expect(output).toMatch(/expected position 2, got 3/)
    expect(
      await tableState("Driver_Classifications", "Driver_ID, Points, Position, wins", "Championship_ID = 'f1_2026'"),
    ).toEqual(
      expected.standings.drivers.map((row: { Driver_ID: string }) => ({
        Driver_ID: row.Driver_ID,
        Points: 0,
        Position: 0,
        wins: null,
      })),
    )
  })

  test("rejects an unknown driver in the drivers championship", async () => {
    pages.standings = editRow(
      pages.standings,
      "Formula 1 Drivers' Standings",
      0,
      (row) => row.replace(">Kimi Antonelli<", ">Nobody Unknown<"),
    )
    const { code, output } = await runTask(championship("drivers_championship"))
    expect(code).toBe(1)
    expect(output).toMatch(/unknown driver unknown/)
  })

  test("rejects a gap in the constructors positions", async () => {
    pages.standings = editRow(
      pages.standings,
      "Formula 1 Constructors' Standings",
      1,
      (row) => setFirstShown(row, "3"),
    )
    const { code, output } = await runTask(championship("constructors_championship"))
    expect(code).toBe(1)
    expect(output).toMatch(/expected position 2, got 3/)
    expect(
      await tableState(
        "Constructors_Classifications",
        "Team_ID, Points, Position, wins",
        "Championship_ID = 'f1_2026'",
      ),
    ).toEqual(
      expected.standings.constructors.map((row: { Team_ID: string }) => ({
        Team_ID: row.Team_ID,
        Points: 0,
        Position: 0,
        wins: null,
      })),
    )
  })

  test("rejects an unknown team in the constructors championship", async () => {
    pages.standings = editRow(
      pages.standings,
      "Formula 1 Constructors' Standings",
      0,
      (row) => row.replace(">Mercedes<", ">Brawn<"),
    )
    const { code, output } = await runTask(championship("constructors_championship"))
    expect(code).toBe(1)
    expect(output).toMatch(/unknown team brawn/)
  })

  test("rejects a truncated drivers championship and leaves the old rows untouched", async () => {
    pages.standings = dropLastRow(pages.standings, "Formula 1 Drivers' Standings")
    const { code, output } = await runTask(championship("drivers_championship"))
    expect(code).toBe(1)
    expect(output).toMatch(/has 25 rows but 24 standings rows were scraped/)
    expect(
      await tableState("Driver_Classifications", "Driver_ID, Points, Position, wins", "Championship_ID = 'f1_2026'"),
    ).toEqual(
      expected.standings.drivers.map((row: { Driver_ID: string }) => ({
        Driver_ID: row.Driver_ID,
        Points: 0,
        Position: 0,
        wins: null,
      })),
    )
  })

  test("requires a round only for session results", async () => {
    const missingYear = await runTask(["--round", "22", "--session", "race"])
    expect(missingYear.code).toBe(1)
    expect(missingYear.output).toMatch(/--year is required/)

    const missing = await runTask(["--year", "2026", "--session", "race"])
    expect(missing.code).toBe(1)
    expect(missing.output).toMatch(/--round is required/)

    const unsupported = await runTask(["--year", "2026", "--round", "22", "--session", "practice"])
    expect(unsupported.code).toBe(1)
    expect(unsupported.output).toMatch(/unsupported session: practice/)
  })
})

test.describe("automatic selection", () => {
  // One row per table is enough for the selector: it only checks presence.
  const qatarComplete = () =>
    db.batch(
      [
        "INSERT INTO FP1 (Race_ID, Driver_ID, Team_ID, Time) VALUES ('qatar_2026', 'antonelli', 'mercedes', 80)",
        "INSERT INTO FP2 (Race_ID, Driver_ID, Team_ID, Time) VALUES ('qatar_2026', 'antonelli', 'mercedes', 80)",
        "INSERT INTO FP3 (Race_ID, Driver_ID, Team_ID, Time) VALUES ('qatar_2026', 'antonelli', 'mercedes', 80)",
        "INSERT INTO Classifications (Race_ID, Driver_ID, Team_ID, Grid_Position) VALUES ('qatar_2026', 'antonelli', 'mercedes', 1)",
        "INSERT INTO Results (Race_ID, Driver_ID, Team_ID, Finishing_Position) VALUES ('qatar_2026', 'antonelli', 'mercedes', 1)",
      ],
      "write",
    )

  test("scrapes only the session that is due", async () => {
    const { code, output } = await runTask([], { SCRAPE_NOW: "2026-11-27T16:30:00Z" })
    expect(code, output).toBe(0)
    expect(output).toContain("fp1")
    expect(requests).toEqual(["/2026/qatar-grand-prix/results"])
    expect(await tableState("FP1", "Driver_ID, Team_ID, Time")).toEqual(expected.practice.fp1)
  })

  test("terminates without scraping outside a race weekend", async () => {
    await qatarComplete()
    const { code, output } = await runTask([], { SCRAPE_NOW: "2026-12-02T12:00:00Z" })
    expect(code, output).toBe(0)
    expect(output).toMatch(/nothing due/)
    expect(requests).toEqual([])
  })

  test("overwrites the race and the championships on the Monday after a GP", async () => {
    pages.qatar = original.race
    await qatarComplete()
    const { code, output } = await runTask([], { SCRAPE_NOW: "2026-11-30T12:00:00Z" })
    expect(code, output).toBe(0)
    expect(requests).toEqual(expect.arrayContaining(["/2026/qatar-grand-prix/results", "/standings"]))

    const results = (
      await db.execute(
        "SELECT Driver_ID, Finishing_Position FROM Results WHERE Race_ID = 'qatar_2026' ORDER BY Result_ID",
      )
    ).rows
    expect(results).toHaveLength(22)
    expect(
      (await db.execute("SELECT Winner_ID FROM Races WHERE Race_ID = 'qatar_2026'")).rows[0].Winner_ID,
    ).toBe("antonelli")
    expect(
      await tableState("Driver_Classifications", "Driver_ID, Points, Position, wins", "Championship_ID = 'f1_2026'"),
    ).toEqual(expected.standings.drivers)
    expect(
      await tableState(
        "Constructors_Classifications",
        "Team_ID, Points, Position, wins",
        "Championship_ID = 'f1_2026'",
      ),
    ).toEqual(expected.standings.constructors)
  })
})
