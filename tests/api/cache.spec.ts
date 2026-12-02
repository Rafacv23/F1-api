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
