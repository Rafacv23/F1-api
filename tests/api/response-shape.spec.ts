import { test, expect } from "@playwright/test"

// Ticket 21: the response-shape fixes (see articles/ for the migration notes).

const BASE_URL = "https://f1api.dev"

const misspellings = /"firstAppeareance"|"firstAppareance"/

// Every payload that embeds a team: lists, detail, results, standings, race summary.
const teamPayloads = [
  "/api/teams",
  "/api/teams/ferrari",
  "/api/2024/teams",
  "/api/2024/teams/ferrari",
  "/api/2024/teams/ferrari/drivers",
  "/api/2024/3/race",
  "/api/2024/3/qualy",
  "/api/2024/3/fp1",
  "/api/2024/5/sprint/race",
  "/api/2024/drivers-championship",
  "/api/2024/constructors-championship",
  "/api/2024",
]

for (const path of teamPayloads) {
  test(`${path} spells firstAppearance correctly`, async ({ request }) => {
    const body = await (await request.get(path)).text()
    expect(body).not.toMatch(misspellings)
    expect(body).toContain('"firstAppearance"')
  })
}

test("race results use numeric positions, a circuit object and a numeric round", async ({
  request,
}) => {
  const data = await (await request.get("/api/2024/3/race")).json()
  expect(data.races.round).toBe(3)
  expect(Array.isArray(data.races.circuit)).toBe(false)
  expect(data.races.circuit.circuitId).toBe("albert_park")
  for (const result of data.races.results) {
    expect(typeof result.position === "number" || result.position === null).toBe(true)
    expect(
      typeof result.gridPosition === "number" || result.gridPosition === null
    ).toBe(true)
  }
  expect(data.races.results[0].position).toBe(1)
  expect(data.races.results[0].driverId).toBe("sainz")
  expect(data.races.results[0].teamId).toBe("ferrari")
})

for (const path of ["/api/2024/3", "/api/2024/3/qualy", "/api/2024/3/fp1", "/api/2024/5/sprint/race"]) {
  test(`${path} returns round as a number`, async ({ request }) => {
    const data = await (await request.get(path)).json()
    expect(data.round ?? data.races.round).toEqual(expect.any(Number))
  })
}

for (const path of [
  "/api/2024/3/fp1",
  "/api/2024/3/fp2",
  "/api/2024/3/fp3",
  "/api/2024/3/qualy",
  "/api/2024/5/sprint/qualy",
  "/api/2024/3/race",
  "/api/2024/5/sprint/race",
  "/api/current/last/fp1",
  "/api/current/last/fp2",
  "/api/current/last/fp3",
  "/api/current/last/qualy",
  "/api/current/last/sprint/qualy",
  "/api/current/last/race",
  "/api/current/last/sprint/race",
]) {
  test(`${path} exposes every result under results`, async ({ request }) => {
    const response = await request.get(path)
    test.skip(response.status() === 404, "no data for this session yet")
    const data = await response.json()
    expect(Array.isArray(data.races.results)).toBe(true)
    for (const result of data.races.results) {
      expect(typeof result.driverId).toBe("string")
      expect(typeof result.teamId).toBe("string")
    }
  })
}

for (const path of ["/api/2024/3/qualy", "/api/2024/5/sprint/qualy"]) {
  test(`${path} returns numeric grid positions`, async ({ request }) => {
    const data = await (await request.get(path)).json()
    const results = data.races.results as Array<{ gridPosition: unknown }>
    for (const result of results) {
      expect(
        typeof result.gridPosition === "number" || result.gridPosition === null
      ).toBe(true)
    }
  })
}

for (const path of [
  "/api/2024/3/race",
  "/api/2024/5/sprint/race",
  "/api/current/last/race",
  "/api/current/last/sprint/race",
]) {
  test(`${path} calls the grid gridPosition`, async ({ request }) => {
    const response = await request.get(path)
    test.skip(response.status() === 404, "no data for this session yet")
    const data = await response.json()
    for (const result of data.races.results) {
      expect(result).not.toHaveProperty("grid")
      expect(
        typeof result.gridPosition === "number" || result.gridPosition === null
      ).toBe(true)
    }
  })
}

// Endpoints that used to return `api: "F1 API"`.
const envelopePaths = [
  "/api/2024/circuits",
  "/api/2024/teams",
  "/api/2024/teams/ferrari",
  "/api/2024/drivers-championship",
  "/api/current/teams",
  "/api/current/drivers-championship",
]

for (const path of envelopePaths) {
  test(`${path} returns the base URL in api and its own url`, async ({ request }) => {
    const response = await request.get(path)
    test.skip(response.status() === 404, "no data for this season yet")
    const data = await response.json()
    expect(data.api).toBe(BASE_URL)
    expect(new URL(data.url).pathname).toBe(path)
  })
}

for (const path of ["/api/current/next", "/api/current/last"]) {
  test(`${path} url points to itself`, async ({ request }) => {
    const response = await request.get(`${path}?timezone=Europe/Madrid`)
    test.skip(response.status() === 404, "outside the season")
    const data = await response.json()
    const url = new URL(data.url)
    expect(url.pathname).toBe(path)
    expect(url.searchParams.get("timezone")).toBe("Europe/Madrid")
  })
}

test("unclassified cars get a null position instead of a text marker", async ({ request }) => {
  const data = await (await request.get("/api/2024/24/race")).json()
  const positions = data.races.results.map((r: { position: unknown }) => r.position)
  expect(positions).toContain(null)
  expect(positions.every((p: unknown) => p === null || typeof p === "number")).toBe(true)
})
