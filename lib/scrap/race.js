import { formatDriver, formatTeam } from "./utils.js"

// Reads the BBC race results table on the current page. Pure scraping: no DB access.
export const scrapeRace = async (page) => {
  // Server-rendered page: if the table isn't there after load it won't appear.
  await page.waitForSelector('table[aria-label="Race"]', { timeout: 10_000 })

  const rows = await page.evaluate(() => {
    const table = document.querySelector('table[aria-label="Race"]')
    const rows = table.querySelectorAll("tbody tr")
    const data = []

    // Every value is rendered twice: a visually-hidden span for screen readers and
    // the aria-hidden one that is displayed. Read just the displayed one, otherwise
    // innerText concatenates both ("AlbonALB", "2525"). Cells can also carry
    // aria-hidden icon wrappers with no text, so take the last non-empty one.
    const shown = (cell) => {
      const spans = [...(cell?.querySelectorAll('span[aria-hidden="true"]') ?? [])]
      return spans.map((span) => span.innerText.trim()).filter(Boolean).pop() || null
    }
    // Names have no aria-hidden twin: the full name is the visible span and the
    // abbreviation (also aria-hidden) is hidden from search engines.
    const fullName = (cell) => cell?.querySelector("span:not([aria-hidden])")?.innerText.trim().toLowerCase() || null

    rows.forEach((row) => {
      const columns = row.querySelectorAll("td div")
      const position = shown(columns[0])?.split("\n")[0] || null
      const driver = fullName(columns[3])
      const team = fullName(columns[5])
      const gridPosition = shown(columns[7])?.split("\n")[0] || null
      const fastLap = shown(columns[10])

      const lapTime = fastLap ? fastLap.match(/\d+:\d+\.\d+/)?.[0] ?? null : null

      const raceTime = shown(columns[11])?.split("\n")[0] || null
      const points = shown(columns[12])?.split("\n")[0] || null

      data.push({ position, driver, team, raceTime, points, gridPosition, lapTime })
    })

    return data
  })

  const results = rows.map((row) => ({
    Driver_ID: row.driver && formatDriver(row.driver),
    Team_ID: formatTeam(row.team),
    Finishing_Position: row.position,
    Grid_Position: row.gridPosition,
    Race_Time: row.raceTime,
    Points_Obtained: parseInt(row.points),
    fast_lap: row.lapTime ?? null,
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
