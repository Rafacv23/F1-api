import { test, expect } from "@playwright/test"

const resources = [
  { path: "drivers", q: "alonso", idKey: "driverId", id: "alonso" },
  { path: "teams", q: "ferrari", idKey: "teamId", id: "ferrari" },
  { path: "circuits", q: "monza", idKey: "circuitId", id: "monza" },
]

for (const { path, q, idKey, id } of resources) {
  test.describe(`GET /api/${path}/search`, async () => {
    test("should return matches for the query", async ({ request }) => {
      const response = await request.get(`/api/${path}/search?q=${q}`)
      expect(response.status()).toBe(200)

      const data = await response.json()
      expect(data).toMatchObject({
        api: expect.any(String),
        url: expect.any(String),
        limit: expect.any(Number),
        offset: expect.any(Number),
        query: q,
        total: expect.any(Number),
        [path]: expect.arrayContaining([expect.objectContaining({ [idKey]: id })]),
      })
    })

    test("should return 404 when nothing matches", async ({ request }) => {
      const response = await request.get(`/api/${path}/search?q=zzzzzz`)
      expect(response.status()).toBe(404)

      const data = await response.json()
      expect(data).toMatchObject({
        api: expect.any(String),
        url: expect.any(String),
        message: expect.any(String),
        status: 404,
      })
    })

    test("should list everything when q is empty", async ({ request }) => {
      const response = await request.get(`/api/${path}/search?q=`)
      expect(response.status()).toBe(200)

      const data = await response.json()
      expect(data.query).toBe("")
      expect(data[path].length).toBe(data.limit)
    })
  })
}
