import { test, expect } from "@playwright/test"
import { createClient, type Client } from "@libsql/client"
import { execFile } from "node:child_process"
import { createServer, type Server } from "node:http"
import { readFileSync, mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

// Seam 2: the update task calls the purge endpoint only after a committed
// insert. The endpoint is a local fake, the DB a throwaway SQLite file.
test.describe.configure({ mode: "serial" })

const fixtures = path.join(import.meta.dirname, "fixtures")
const originalHtml = readFileSync(path.join(fixtures, "qatar-2026-practice.html"), "utf8")
const standingsHtml = readFileSync(path.join(fixtures, "standings-2026.html"), "utf8")
const seed = readFileSync(path.join(fixtures, "seed-2026.sql"), "utf8")

let html = originalHtml
let purgeCalls: Array<{ authorization: string | undefined }> = []
let purgeStatus = 200
let server: Server
let baseUrl: string
let dbUrl: string
let db: Client

test.beforeAll(async () => {
  server = createServer((req, res) => {
    if (req.method === "POST" && req.url === "/api/purge") {
      purgeCalls.push({ authorization: req.headers.authorization })
      res.writeHead(purgeStatus, { "content-type": "application/json" }).end('{"purged":["live"]}')
      return
    }
    if (req.url === "/2026/qatar-grand-prix/results") {
      res.writeHead(200, { "content-type": "text/html" }).end(html)
      return
    }
    if (req.url === "/standings") {
      res.writeHead(200, { "content-type": "text/html" }).end(standingsHtml)
      return
    }
    res.writeHead(404).end()
  })
  await new Promise<void>((r) => server.listen(0, r))
  baseUrl = `http://localhost:${(server.address() as { port: number }).port}`
})

test.afterAll(() => server.close())

test.beforeEach(async () => {
  html = originalHtml
  purgeCalls = []
  purgeStatus = 200
  dbUrl = `file:${path.join(mkdtempSync(path.join(tmpdir(), "f1-purge-")), "test.db")}`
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

const purgeEnv = () => ({ PURGE_URL: `${baseUrl}/api/purge`, PURGE_SECRET: "test-purge-secret" })
const qatar = ["--year", "2026", "--round", "22", "--session", "fp1"]

const fpRows = async (table: "FP1" | "FP2") =>
  (await db.execute(`SELECT Driver_ID FROM ${table} WHERE Race_ID = 'qatar_2026'`)).rows

const championshipRows = async () =>
  (
    await db.execute(
      "SELECT Driver_ID FROM Driver_Classifications WHERE Championship_ID = 'f1_2026' AND Position > 0",
    )
  ).rows

const dropLastRow = (page: string, label: string) => {
  const start = page.indexOf(`aria-label="${label}"`)
  const end = page.indexOf("</table>", start)
  const rows = page.slice(start, end).split("</tr>")
  rows[rows.length - 2] = ""
  return page.slice(0, start) + rows.join("</tr>") + page.slice(end)
}

test("purges the live cache after a successful insert", async () => {
  const { code, output } = await runTask(qatar, purgeEnv())
  expect(code, output).toBe(0)
  expect(purgeCalls).toEqual([{ authorization: "Bearer test-purge-secret" }])
  expect(await fpRows("FP1")).toHaveLength(22)
})

test("purges once per session inserted in an automatic pass", async () => {
  // At 20:30 UTC both FP1 and FP2 are due in Qatar.
  const { code, output } = await runTask([], { ...purgeEnv(), SCRAPE_NOW: "2026-11-27T20:30:00Z" })
  expect(code, output).toBe(0)
  expect(purgeCalls).toHaveLength(2)
  expect(await fpRows("FP1")).toHaveLength(22)
  expect(await fpRows("FP2")).toHaveLength(22)
})

test("purges after a championship update", async () => {
  const { code, output } = await runTask(["--year", "2026", "--session", "drivers_championship"], purgeEnv())
  expect(code, output).toBe(0)
  expect(purgeCalls).toHaveLength(1)
  expect(await championshipRows()).toHaveLength(25)
})

test("does not purge when no session is due", async () => {
  const { code, output } = await runTask([], { ...purgeEnv(), SCRAPE_NOW: "2026-12-02T12:00:00Z" })
  expect(code, output).toBe(0)
  expect(output).toMatch(/nothing due/)
  expect(purgeCalls).toEqual([])
})

test("does not purge when validation fails", async () => {
  html = dropLastRow(html, "First Practice")
  const { code, output } = await runTask(qatar, purgeEnv())
  expect(code).toBe(1)
  expect(output).toMatch(/expected 22 drivers, got 21/)
  expect(purgeCalls).toEqual([])
  expect(await fpRows("FP1")).toEqual([])
})

test("fails the run when the purge endpoint rejects the request", async () => {
  purgeStatus = 500
  const { code, output } = await runTask(qatar, purgeEnv())
  expect(code).toBe(1)
  expect(output).toMatch(/cache purge failed: 500/)
  expect(purgeCalls).toHaveLength(1)
  // The insert is committed before the purge, so a failed purge must not roll it back.
  expect(await fpRows("FP1")).toHaveLength(22)
})

test("keeps scraping after a purge failure and still fails the run", async () => {
  purgeStatus = 500
  const { code, output } = await runTask([], { ...purgeEnv(), SCRAPE_NOW: "2026-11-27T20:30:00Z" })
  expect(code).toBe(1)
  expect(output).toMatch(/cache purge failed for 2 session\(s\)/)
  expect(purgeCalls).toHaveLength(2)
  // Both sessions were committed even though neither purge worked.
  expect(await fpRows("FP1")).toHaveLength(22)
  expect(await fpRows("FP2")).toHaveLength(22)
})

test("fails when PURGE_URL is set without PURGE_SECRET", async () => {
  const { code, output } = await runTask(qatar, { PURGE_URL: `${baseUrl}/api/purge` })
  expect(code).toBe(1)
  expect(output).toMatch(/PURGE_SECRET is required/)
  expect(purgeCalls).toEqual([])
})

test("skips the purge when no PURGE_URL is configured", async () => {
  const { code, output } = await runTask(qatar)
  expect(code, output).toBe(0)
  expect(purgeCalls).toEqual([])
  expect(await fpRows("FP1")).toHaveLength(22)
})
