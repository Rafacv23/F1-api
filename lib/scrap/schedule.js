// Pure calendar selection for the update task: given "now", the calendar rows
// and which sessions already have results, decide what to scrape.
const HOUR = 60 * 60 * 1000
const THREE_HOURS = 3 * HOUR
const DAY = 24 * HOUR

// Chronological order of the sessions stored in `Races`.
const CALENDAR_SESSIONS = [
  ["fp1", "FP1_Date", "FP1_Time"],
  ["fp2", "FP2_Date", "FP2_Time"],
  ["fp3", "FP3_Date", "FP3_Time"],
  ["qualy", "Qualy_Date", "Qualy_Time"],
  ["sprint_qualy", "Sprint_Qualy_Date", "Sprint_Qualy_Time"],
  ["sprint_race", "Sprint_Race_Date", "Sprint_Race_Time"],
  ["race", "Race_Date", "Race_Time"],
]

const startOf = (race, dateColumn, timeColumn) => {
  const date = race[dateColumn]
  const time = race[timeColumn]
  if (!date || !time) return null
  const stamp = `${String(date)}T${String(time)}${String(time).endsWith("Z") ? "" : "Z"}`
  const value = Date.parse(stamp)
  return Number.isNaN(value) ? null : value
}

const isoDay = (value) => new Date(value).toISOString().slice(0, 10)

// The Monday strictly after the race (Sunday -> next day, Saturday -> two days).
const mondayAfter = (raceDate) => {
  const day = Date.parse(`${raceDate}T00:00:00Z`)
  if (Number.isNaN(day)) return null
  const weekday = new Date(day).getUTCDay()
  const offset = weekday === 1 ? 7 : (8 - weekday) % 7
  return isoDay(day + offset * DAY)
}

const CHAMPIONSHIPS = ["drivers_championship", "constructors_championship"]

// A race weekend runs from the day of its first session until the end of the
// Monday after the race. Outside that window the task has nothing to do.
const inWeekend = (race, now) => {
  const starts = CALENDAR_SESSIONS.map(([, dateColumn, timeColumn]) =>
    startOf(race, dateColumn, timeColumn),
  ).filter((value) => value !== null)
  const monday = mondayAfter(race.Race_Date)
  if (!starts.length || monday === null) return false
  const start = new Date(Math.min(...starts))
  start.setUTCHours(0, 0, 0, 0)
  const end = Date.parse(`${monday}T00:00:00Z`) + DAY
  return now.getTime() >= start.getTime() && now.getTime() < end
}

export const selectSessions = ({ now, races, completed = {} }) => {
  const due = []
  const seen = new Set()
  const addIfNew = (item) => {
    const key = `${item.session}:${item.raceId ?? item.year}`
    if (seen.has(key)) return
    seen.add(key)
    due.push(item)
  }

  for (const race of races) {
    if (!inWeekend(race, now)) continue
    for (const [session, dateColumn, timeColumn] of CALENDAR_SESSIONS) {
      const start = startOf(race, dateColumn, timeColumn)
      if (start === null || now.getTime() - start < THREE_HOURS) continue
      if (completed[session]?.has(race.Race_ID)) continue
      addIfNew({ session, raceId: race.Race_ID, round: race.Round, year: race.Year, start })
    }
  }

  // The Monday after a GP always overwrites the race (and the sprint, if the
  // weekend had one) and both championships, even when results already exist.
  // It only needs the date: a missing session time must not hide the race.
  const today = isoDay(now.getTime())
  for (const race of races) {
    if (mondayAfter(race.Race_Date) !== today) continue
    for (const [session, dateColumn, timeColumn] of CALENDAR_SESSIONS) {
      if (session !== "race" && session !== "sprint_race") continue
      const date = race[dateColumn]
      if (!date) continue
      const start = startOf(race, dateColumn, timeColumn) ?? Date.parse(`${date}T00:00:00Z`)
      addIfNew({ session, raceId: race.Race_ID, round: race.Round, year: race.Year, start })
    }
    for (const session of CHAMPIONSHIPS) {
      addIfNew({ session, raceId: null, round: null, year: race.Year, start: Number.MAX_SAFE_INTEGER })
    }
  }

  return due.sort((a, b) => a.start - b.start)
}
