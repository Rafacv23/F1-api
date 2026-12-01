import { test, expect } from "@playwright/test"

// /next 404s once the season's last race is done; /last 404s before the first one.
for (const path of ["next", "last"]) {
  test.describe(`GET /api/current/${path}`, async () => {
    test(`should return the ${path} race of the current season`, async ({
      request,
    }) => {
      const response = await request.get(`/api/current/${path}`)
      const data = await response.json()

      if (response.status() === 404) {
        expect(data).toMatchObject({ message: expect.any(String), status: 404 })
        return
      }

      expect(response.status()).toBe(200)
      expect(data).toMatchObject({
        api: expect.any(String),
        url: expect.any(String),
        total: 1,
        season: expect.any(Number),
        round: expect.any(Number),
        championship: {
          championshipId: expect.any(String),
          year: data.season,
        },
        race: [
          {
            raceId: expect.any(String),
            raceName: expect.any(String),
            round: data.round,
            schedule: { race: { date: expect.any(String) } },
            circuit: { circuitId: expect.any(String) },
          },
        ],
      })
    })
  })
}
