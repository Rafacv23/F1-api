import { test, expect } from "@playwright/test"
import { CURRENT_YEAR } from "../../lib/constants"

const sMaxAge = (header: string | undefined) =>
  Number(/s-maxage=(\d+)/.exec(header ?? "")?.[1])

const DAY = 86400
const TEN_MINUTES = 600

test.describe("Cache-Control tiers", () => {
  test("closed seasons are cached on the CDN for days", async ({ request }) => {
    const response = await request.get(`/api/${CURRENT_YEAR - 3}`)
    expect(response.status()).toBe(200)
    expect(sMaxAge(response.headers()["cache-control"])).toBeGreaterThanOrEqual(
      DAY
    )
  })

  test("current/* is cached briefly", async ({ request }) => {
    const response = await request.get(`/api/current`)
    expect(response.status()).toBe(200)
    expect(sMaxAge(response.headers()["cache-control"])).toBeLessThanOrEqual(
      TEN_MINUTES
    )
  })

  test("the season in progress by year is cached briefly", async ({
    request,
  }) => {
    const response = await request.get(`/api/${CURRENT_YEAR}/1`)
    expect(response.status()).toBe(200)
    expect(sMaxAge(response.headers()["cache-control"])).toBeLessThanOrEqual(
      TEN_MINUTES
    )
  })
})

test.describe("404 responses", () => {
  test("a missing live resource is cached briefly and tagged for purge", async ({
    request,
  }) => {
    const response = await request.get(`/api/current/drivers/not_a_driver`)
    expect(response.status()).toBe(404)
    const headers = response.headers()
    expect(sMaxAge(headers["cache-control"])).toBeGreaterThan(0)
    expect(sMaxAge(headers["cache-control"])).toBeLessThanOrEqual(TEN_MINUTES)
    expect(headers["vercel-cache-tag"]).toBe("live")
  })

  test("a missing historic resource is cached for days", async ({ request }) => {
    const response = await request.get(`/api/${CURRENT_YEAR - 3}/99/race`)
    expect(response.status()).toBe(404)
    expect(sMaxAge(response.headers()["cache-control"])).toBeGreaterThanOrEqual(
      DAY
    )
  })
})
