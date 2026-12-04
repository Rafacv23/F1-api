import { test, expect } from "@playwright/test"

test.describe("GET /api/[year]/compare/[driverId1]/[driverId2]", async () => {
  test("should compare two drivers of the same season", async ({ request }) => {
    const response = await request.get(`/api/2024/compare/max_verstappen/norris`)
    expect(response.status()).toBe(200)

    const data = await response.json()
    expect(data).toMatchObject({
      api: expect.any(String),
      url: expect.any(String),
      season: 2024,
      championshipId: "f1_2024",
      drivers: [
        { driverId1: "max_verstappen", name: "Max", surname: "Verstappen" },
        { driverId2: "norris", name: "Lando", surname: "Norris" },
      ],
      comparison: {
        totalRaces: expect.any(Number),
        championship: {
          totalPoints: {
            max_verstappen: expect.any(Number),
            norris: expect.any(Number),
          },
          position: { max_verstappen: 1, norris: 2 },
        },
        raceComparison: expect.any(Object),
        qualifyingComparison: expect.any(Object),
        wins: expect.any(Object),
        podiums: expect.any(Object),
        poles: expect.any(Object),
        pointFinishes: expect.any(Object),
        bestRaceFinish: expect.any(Object),
        bestGridPosition: expect.any(Object),
        dnfs: expect.any(Object),
      },
    })
  })

  test("should keep each driver's data when the order is swapped", async ({
    request,
  }) => {
    const response = await request.get(`/api/2024/compare/norris/max_verstappen`)
    const data = await response.json()

    expect(data.drivers).toMatchObject([
      { driverId1: "norris", surname: "Norris" },
      { driverId2: "max_verstappen", surname: "Verstappen" },
    ])
    expect(data.comparison.championship.position).toEqual({
      norris: 2,
      max_verstappen: 1,
    })
  })

  test("should return 404 when a driver does not exist", async ({ request }) => {
    const response = await request.get(`/api/2024/compare/max_verstappen/nope`)
    expect(response.status()).toBe(404)

    const data = await response.json()
    expect(data).toMatchObject({
      api: expect.any(String),
      url: expect.any(String),
      message: expect.any(String),
      status: 404,
    })
  })
})
