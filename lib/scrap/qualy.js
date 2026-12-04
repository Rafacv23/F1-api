import { formatDriver, formatTeam } from "./utils.js"
import { readTable, toNumber } from "./table.js"

const time = (value) => (value && value !== "not available" && value !== "-" ? value : null)

// Reads the qualifying classification from the BBC results page. Pure scraping: no DB access.
export const scrapeQualy = async (page) => {
  const label = "Qualification"
  await page.waitForSelector(`table[aria-label="${label}"]`, { timeout: 10_000 })
  const rows = await readTable(page, label, {
    position: [0],
    driver: [3, "name"],
    team: [5, "name"],
    q1: [7],
    q2: [11],
    q3: [15],
  })

  return rows.map((row) => ({
    Driver_ID: formatDriver(row.driver),
    Team_ID: formatTeam(row.team),
    Grid_Position: toNumber(row.position),
    Q1: time(row.q1),
    Q2: time(row.q2),
    Q3: time(row.q3),
  }))
}
