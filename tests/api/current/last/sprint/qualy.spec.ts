import { test, expect } from "@playwright/test"

test.describe("GET /api/current/last/sprint/qualy", async () => {
  for (const query of ["", "?limit=1&offset=1"]) {
    test(`should return the last sprint qualy of the current season${query}`, async ({
      request,
    }) => {
      const response = await request.get(`/api/current/last/sprint/qualy${query}`)
      expect(response.status()).toBe(200)

      const data = await response.json()
      expect(data).toMatchObject({
        api: expect.any(String),
        url: expect.any(String),
        limit: expect.any(Number),
        offset: expect.any(Number),
        total: expect.any(Number),
        season: expect.any(Number),
        races: {
          round: expect.any(Number),
          date: expect.any(String),
          time: expect.any(String),
          url: expect.any(String),
          raceId: expect.any(String),
          raceName: expect.any(String),
          circuit: expect.any(Object),
          sprintQualyResults: expect.any(Array),
        },
      })
    })
  }
})
