import { formatDriver, formatTeam } from "./utils.js"
import { readTable } from "./table.js"

// Reads the BBC race results table on the current page. Pure scraping: no DB access.
export const scrapeRace = async (page) => {
  // Server-rendered page: if the table isn't there after load it won't appear.
  await page.waitForSelector('table[aria-label="Race"]', { timeout: 10_000 })

  const rows = await readTable(page, "Race", {
    position: [0],
    driver: [3, "name"],
    team: [5, "name"],
    gridPosition: [7],
    fastLap: [10],
    raceTime: [11],
    points: [12],
  })

  const results = rows.map((row) => ({
    Driver_ID: row.driver && formatDriver(row.driver),
    Team_ID: formatTeam(row.team),
    Finishing_Position: row.position,
    Grid_Position: row.gridPosition,
    Race_Time: row.raceTime,
    Points_Obtained: parseInt(row.points),
    fast_lap: row.fastLap ? (row.fastLap.match(/\d+:\d+\.\d+/)?.[0] ?? null) : null,
  }))

  // Fastest overall lap of the race, compared in seconds ("1:9.5" sorts after "1:25.0" as a string).
  const seconds = (lap) => {
    const [minutes, secs] = lap.split(":")
    return Number(minutes) * 60 + Number(secs)
  }
  const fastestLap = results.reduce(
    (acc, result) =>
      result.fast_lap && (!acc.lapTime || seconds(result.fast_lap) < seconds(acc.lapTime))
        ? { lapTime: result.fast_lap, driverId: result.Driver_ID, teamId: result.Team_ID }
        : acc,
    { lapTime: null, driverId: null, teamId: null },
  )

  return { results, fastestLap }
}
