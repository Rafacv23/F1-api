import { formatDriver, formatTeam } from "./utils.js"
import { readTable, toNumber } from "./table.js"

const toWins = (value) => {
  const count = toNumber(value) ?? 0
  return count > 0 ? count : null
}

// Reads the drivers' championship standings from the BBC standings page.
export const scrapeDriversChampionship = async (page) => {
  const label = "Formula 1 Drivers' Standings"
  await page.waitForSelector(`table[aria-label="${label}"]`, { timeout: 10_000 })
  const rows = await readTable(page, label, {
    position: [0],
    driver: [3, "name"],
    team: [5, "name"],
    wins: [7],
    points: [8],
  })

  return rows.map((row) => ({
    Driver_ID: formatDriver(row.driver),
    Team_ID: formatTeam(row.team),
    Position: toNumber(row.position),
    Points: toNumber(row.points),
    wins: toWins(row.wins),
  }))
}

// Reads the constructors' championship standings from the BBC standings page.
export const scrapeConstructorsChampionship = async (page) => {
  const label = "Formula 1 Constructors' Standings"
  await page.waitForSelector(`table[aria-label="${label}"]`, { timeout: 10_000 })
  const rows = await readTable(page, label, {
    position: [0],
    team: [1, "name"],
    wins: [3],
    points: [4],
  })

  return rows.map((row) => ({
    Team_ID: formatTeam(row.team),
    Position: toNumber(row.position),
    Points: toNumber(row.points),
    wins: toWins(row.wins),
  }))
}
