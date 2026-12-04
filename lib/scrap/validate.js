// ponytail: fixed 22-car grid (11 teams x 2); read it from the DB if the grid size changes mid-era.
export const EXPECTED_DRIVERS = 22
export const RACE_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]
export const SPRINT_POINTS = [8, 7, 6, 5, 4, 3, 2, 1]

const isClassified = (position) => /^\d+$/.test(String(position ?? ""))

// Returns a list of human-readable problems; empty means the session is safe to insert.
// Sessions without points (practice, qualifying) are fully classified; races may end
// with non-numeric positions ("-", "NC") after the classified drivers.
const validateSession = (results, { drivers, teams }, { positionKey, points = null }) => {
  const errors = []

  if (results.length !== EXPECTED_DRIVERS) {
    errors.push(`expected ${EXPECTED_DRIVERS} drivers, got ${results.length}`)
  }

  const classified = results.filter((result) => isClassified(result[positionKey])).length
  results.forEach((result, i) => {
    if (i < classified && String(result[positionKey]) !== String(i + 1)) {
      errors.push(`row ${i + 1}: expected position ${i + 1}, got ${result[positionKey]}`)
    }
    if (i >= classified && isClassified(result[positionKey])) {
      errors.push(`row ${i + 1}: classified position ${result[positionKey]} after an unclassified one`)
    }
    if (result.Driver_ID !== undefined && !drivers.has(result.Driver_ID)) {
      errors.push(`row ${i + 1}: unknown driver ${result.Driver_ID}`)
    }
    if (result.Team_ID !== undefined && !teams.has(result.Team_ID)) {
      errors.push(`row ${i + 1}: unknown team ${result.Team_ID}`)
    }
    if (points) {
      const expected = i < classified ? (points[i] ?? 0) : 0
      if (result.Points_Obtained !== expected) {
        errors.push(`row ${i + 1}: expected ${expected} points, got ${result.Points_Obtained}`)
      }
    }
  })

  return errors
}

export const validatePractice = (results, known) =>
  validateSession(results, known, { positionKey: "Position" })

export const validateQualy = (results, known) =>
  validateSession(results, known, { positionKey: "Grid_Position" })

// ponytail: full points only; half-points races (shortened) fail and need a manual insert.
export const validateRace = (results, known) =>
  validateSession(results, known, { positionKey: "Finishing_Position", points: RACE_POINTS })

export const validateSprintRace = (results, known) => {
  const errors = validateSession(results, known, { positionKey: "Finishing_Position", points: SPRINT_POINTS })

  // The grid comes from the sprint qualifying table; without it the insert would store nulls.
  const grid = results.map((result) => result.Grid_Position).sort((a, b) => a - b)
  if (grid.some((position, i) => position !== i + 1)) {
    errors.push("sprint grid positions are missing or not consecutive")
  }

  return errors
}

const validateStandings = (results, { drivers, teams }, kind) => {
  const errors = []
  const seen = new Set()

  results.forEach((result, i) => {
    if (result.Position !== i + 1) {
      errors.push(`row ${i + 1}: expected position ${i + 1}, got ${result.Position}`)
    }
    if (result.Points === null || !Number.isFinite(result.Points) || result.Points < 0) {
      errors.push(`row ${i + 1}: invalid points ${result.Points}`)
    }
    if (kind === "drivers") {
      if (!drivers.has(result.Driver_ID)) errors.push(`row ${i + 1}: unknown driver ${result.Driver_ID}`)
      if (!teams.has(result.Team_ID)) errors.push(`row ${i + 1}: unknown team ${result.Team_ID}`)
      if (seen.has(result.Driver_ID)) errors.push(`row ${i + 1}: duplicate driver ${result.Driver_ID}`)
      seen.add(result.Driver_ID)
    } else {
      if (!teams.has(result.Team_ID)) errors.push(`row ${i + 1}: unknown team ${result.Team_ID}`)
      if (seen.has(result.Team_ID)) errors.push(`row ${i + 1}: duplicate team ${result.Team_ID}`)
      seen.add(result.Team_ID)
    }
  })

  return errors
}

export const validateDriversChampionship = (results, known) => validateStandings(results, known, "drivers")
export const validateConstructorsChampionship = (results, known) => validateStandings(results, known, "teams")

// Maps a session name to its validator. `data` is the scraper output for that session.
export const sessionErrors = (session, data, known) => {
  switch (session) {
    case "fp1":
    case "fp2":
    case "fp3":
      return validatePractice(data, known)
    case "qualy":
    case "sprint_qualy":
      return validateQualy(data, known)
    case "race": {
      const errors = validateRace(data.results, known)
      if (!data.fastestLap.lapTime) errors.push("no fastest lap found")
      return errors
    }
    case "sprint_race":
      return validateSprintRace(data, known)
    case "drivers_championship":
      return validateDriversChampionship(data, known)
    case "constructors_championship":
      return validateConstructorsChampionship(data, known)
    default:
      throw new Error(`unsupported session: ${session}`)
  }
}
