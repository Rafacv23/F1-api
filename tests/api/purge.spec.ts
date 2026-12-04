import { test, expect } from "@playwright/test"
import { CURRENT_YEAR } from "../../lib/constants"

// Must match PURGE_SECRET in playwright.config.ts webServer env.
const SECRET = "test-purge-secret"

test.describe("Cache purge", () => {
  test("rejects requests without a secret", async ({ request }) => {
    const response = await request.post("/api/purge")
    expect(response.status()).toBe(401)
  })

  test("rejects a wrong secret", async ({ request }) => {
    const response = await request.post("/api/purge", {
      headers: { Authorization: "Bearer wrong" },
    })
    expect(response.status()).toBe(401)
  })

  test("purges with a valid secret", async ({ request }) => {
    const response = await request.post("/api/purge", {
      headers: { Authorization: `Bearer ${SECRET}` },
    })
    expect(response.status()).toBe(200)
    expect(await response.json()).toEqual({ purged: ["live"] })
  })

  test("live responses carry the purge tag, closed seasons don't", async ({
    request,
  }) => {
    const live = await request.get("/api/current")
    expect(live.headers()["vercel-cache-tag"]).toBe("live")
    const closed = await request.get(`/api/${CURRENT_YEAR - 3}`)
    expect(closed.headers()["vercel-cache-tag"]).toBeUndefined()
  })
})
