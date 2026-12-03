import { formatDriver, formatTeam } from "./utils.js"
import { readTable, toNumber } from "./table.js"

const time = (value) => (value && value !== "not available" && value !== "-" ? value : null)
const position = (value) => (/^\d+$/.test(value ?? "") ? Number(value) : "-")

// Reads the sprint qualifying classification from the BBC results page. Pure scraping: no DB access.
export const scrapeSprintQualy = async (page) => {
  const label = "Sprint Qualifying"
  await page.waitForSelector(`table[aria-label="${label}"]`, { timeout: 10_000 })
  const rows = await readTable(page, label, {
    position: [0],
    driver: [3, "name"],
    team: [5, "name"],
    sq1: [7],
    sq2: [11],
    sq3: [15],
  })

  return rows.map((row) => ({
    Driver_ID: formatDriver(row.driver),
    Team_ID: formatTeam(row.team),
    Grid_Position: toNumber(row.position),
    SQ1: time(row.sq1),
    SQ2: time(row.sq2),
    SQ3: time(row.sq3),
  }))
}

// Reads sprint race results. The BBC sprint table has no grid column, so the
// sprint qualifying classification on the same page is used as the start grid.
export const scrapeSprintRace = async (page) => {
  const label = "Sprint"
  await page.waitForSelector(`table[aria-label="${label}"]`, { timeout: 10_000 })
  const rows = await readTable(page, label, {
    position: [0],
    driver: [3, "name"],
    team: [5, "name"],
    laps: [7],
    time: [8],
    points: [9],
  })

  const qualyGrid = new Map()
  if (await page.$('table[aria-label="Sprint Qualifying"]')) {
    const qualy = await readTable(page, "Sprint Qualifying", { position: [0], driver: [3, "name"] })
    for (const row of qualy) qualyGrid.set(formatDriver(row.driver), toNumber(row.position))
  }

  return rows.map((row) => {
    const driverId = formatDriver(row.driver)
    return {
      Driver_ID: driverId,
      Team_ID: formatTeam(row.team),
      Finishing_Position: position(row.position),
      Grid_Position: qualyGrid.get(driverId) ?? null,
      Laps: toNumber(row.laps),
      Race_Time: row.time,
      Points_Obtained: toNumber(row.points) ?? 0,
    }
  })
}
