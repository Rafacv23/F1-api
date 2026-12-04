import { test, expect } from "@playwright/test"
import { createClient, type Client } from "@libsql/client"
import { execFile } from "node:child_process"
import { createServer, type Server } from "node:http"
import { readFileSync, mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

// Seam 2: run the update task end to end against a saved 2026 BBC page served
// locally and a throwaway SQLite DB seeded with the 2026 calendar. No network, no Turso.
test.describe.configure({ mode: "serial" })

const fixtures = path.join(import.meta.dirname, "fixtures")
const originalHtml = readFileSync(path.join(fixtures, "qatar-2026-race.html"), "utf8")
const seed = readFileSync(path.join(fixtures, "seed-2026.sql"), "utf8")
const expected = JSON.parse(readFileSync(path.join(fixtures, "qatar-2026-expected.json"), "utf8"))

let html = originalHtml
let server: Server
let baseUrl: string
let dbUrl: string
let db: Client

test.beforeAll(async () => {
  server = createServer((req, res) => {
    if (req.url === "/2026/qatar-grand-prix/results") {
      res.writeHead(200, { "content-type": "text/html" }).end(html)
    } else res.writeHead(404).end()
  })
  await new Promise<void>((r) => server.listen(0, r))
  baseUrl = `http://localhost:${(server.address() as { port: number }).port}`
})

test.afterAll(() => server.close())

test.beforeEach(async () => {
  html = originalHtml
  dbUrl = `file:${path.join(mkdtempSync(path.join(tmpdir(), "f1-update-")), "test.db")}`
  db = createClient({ url: dbUrl })
  await db.executeMultiple(seed)
})

test.afterEach(() => db.close())

const runTask = (args = ["--year", "2026", "--round", "22", "--session", "race"]) =>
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
        },
      },
      (err, stdout, stderr) =>
        resolve({ code: err ? (typeof err.code === "number" ? err.code : 1) : 0, output: stdout + stderr }),
    )
  })

const dbState = async () => ({
  race: (
    await db.execute(
      "SELECT Winner_ID, Team_Winner_ID, fast_lap, fast_lap_driver_id, fast_lap_team_id FROM Races WHERE Race_ID = 'qatar_2026'",
    )
  ).rows.map((r) => ({ ...r }))[0],
  results: (
    await db.execute(
      "SELECT Driver_ID, Team_ID, Finishing_Position, Grid_Position, Race_Time, Points_Obtained, fast_lap FROM Results WHERE Race_ID = 'qatar_2026' ORDER BY Result_ID",
    )
  ).rows.map((r) => ({ ...r })),
})

// Split the race table into rows so a test can break one of them.
const editRow = (i: number, edit: (row: string) => string) => {
  const rows = html.split("</tr>")
  rows[i + 1] = edit(rows[i + 1]) // rows[0] is the header row
  html = rows.join("</tr>")
}
const lastRowIndex = () => html.split("</tr>").length - 3

test("inserts the race results and updates the race", async () => {
  const { code, output } = await runTask()
  expect(code, output).toBe(0)
  expect(await dbState()).toEqual(expected)
})

test("running it twice leaves the same state", async () => {
  expect((await runTask()).code).toBe(0)
  expect((await runTask()).code).toBe(0)
  expect(await dbState()).toEqual(expected)
})

test("a rerun overwrites results already in the DB", async () => {
  expect((await runTask()).code).toBe(0)
  // Post-race penalty: P2 and P3 swap on the corrected page.
  editRow(1, (row) => row.replace(">George Russell<", ">PLACEHOLDER<"))
  editRow(2, (row) => row.replace(">Oscar Piastri<", ">George Russell<").replace(/>McLaren</g, ">Mercedes<"))
  editRow(1, (row) => row.replace(">PLACEHOLDER<", ">Oscar Piastri<").replace(/>Mercedes</g, ">McLaren<"))
  expect((await runTask()).code).toBe(0)
  const { results } = await dbState()
  expect(results).toHaveLength(22)
  expect(results.slice(1, 3).map((r) => [r.Driver_ID, r.Team_ID])).toEqual([
    ["piastri", "mclaren"],
    ["russell", "mercedes"],
  ])
})

test("rejects a race with no fastest lap and inserts nothing", async () => {
  // Drop every lap time: the race table reader finds no fastest lap at all.
  html = html.replace(/(aria-hidden="true">)\d+:\d+\.\d+(<\/span>)/g, "$1$2")
  const before = await dbState()
  const { code, output } = await runTask()
  expect(code).toBe(1)
  expect(output).toMatch(/no fastest lap found/)
  expect(await dbState()).toEqual(before)
})

const rejects = (name: string, breakFixture: () => void, message: RegExp) =>
  test(`rejects ${name} and inserts nothing`, async () => {
    breakFixture()
    const before = await dbState()
    const { code, output } = await runTask()
    expect(code).toBe(1)
    expect(output).toMatch(message)
    expect(await dbState()).toEqual(before)
  })

rejects(
  "an unknown driver",
  () => editRow(0, (row) => row.replace(">Kimi Antonelli<", ">Nobody Unknown<")),
  /unknown driver unknown/,
)
rejects(
  "an unknown team",
  () => editRow(0, (row) => row.replace(/>Mercedes</g, ">Brawn<")),
  /unknown team brawn/,
)
rejects(
  "a gap in the positions",
  () => editRow(2, (row) => row.replace(/>3<\/span>/g, ">4</span>")),
  /expected position 3, got 4/,
)
rejects("too few drivers", () => editRow(lastRowIndex(), () => ""), /expected 22 drivers, got 21/)
rejects(
  "inconsistent points",
  () => editRow(0, (row) => row.replace(/>25<\/span>/g, ">26</span>")),
  /expected 25 points, got 26/,
)
rejects("a scrape that finds no table", () => (html = "<html></html>"), /Timeout|waitForSelector/)
