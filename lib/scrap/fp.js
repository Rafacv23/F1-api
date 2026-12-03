import { formatDriver, formatTeam } from "./utils.js"
import { readTable, toNumber } from "./table.js"

const PRACTICE_LABELS = {
  fp1: "First Practice",
  fp2: "Second Practice",
  fp3: "3rd Practice",
}

// Reads one practice session from the BBC results page. Pure scraping: no DB access.
export const scrapePractice = async (page, session) => {
  const label = PRACTICE_LABELS[session]
  if (!label) throw new Error(`unsupported practice session: ${session}`)

  await page.waitForSelector(`table[aria-label="${label}"]`, { timeout: 10_000 })
  const rows = await readTable(page, label, {
    position: [0],
    driver: [3, "name"],
    team: [5, "name"],
    time: [7],
  })

  return rows.map((row) => ({
    Driver_ID: formatDriver(row.driver),
    Team_ID: formatTeam(row.team),
    Time: row.time,
    Position: toNumber(row.position),
  }))
}
