import { expect, test } from "@playwright/test"

const redirects: [from: string, pathname: string, hash: string][] = [
  ["/docs/drivers", "/docs", "#tag/drivers"],
  ["/docs/teams", "/docs", "#tag/teams"],
  ["/docs/seasons", "/docs", "#tag/seasons"],
  ["/docs/results", "/docs", "#tag/races"],
  ["/docs/standings", "/docs", "#tag/standings"],
  ["/docs/circuits", "/docs", "#tag/circuits"],
  ["/docs/races", "/docs", "#tag/races"],
  ["/docs/drivers/driverId", "/docs", "#tag/drivers"],
  ["/docs/drivers/current-driverId", "/docs", "#tag/drivers"],
  ["/docs/teams/current-teamId-drivers", "/docs", "#tag/teams"],
  ["/docs/results/round-race", "/docs", "#tag/races"],
  ["/docs/results/current-sprintQualy", "/docs", "#tag/races"],
  ["/docs/standings/drivers-championship", "/docs", "#tag/standings"],
  ["/docs/circuits/circuitId", "/docs", "#tag/circuits"],
  ["/docs/races/current-next", "/docs", "#tag/races"],
  ["/es/docs/drivers", "/docs", "#tag/drivers"],
  ["/es/docs/drivers/driverId", "/docs", "#tag/drivers"],
]

test.describe("legacy docs redirects", () => {
  // The Scalar page is heavy to compile on a cold dev server.
  test.slow()

  for (const [from, pathname, hash] of redirects) {
    test(`${from} redirects to ${pathname}${hash}`, async ({ request }) => {
      const response = await request.get(from, { maxRedirects: 0 })

      expect(response.status()).toBe(301)

      const location = new URL(response.headers().location, response.url())
      expect(location.pathname).toBe(pathname)
      expect(location.hash).toBe(hash)
    })
  }

  test("localized docs index redirects to the English reference", async ({
    request,
  }) => {
    const response = await request.get("/es/docs", { maxRedirects: 0 })

    expect(response.status()).toBe(301)
    expect(new URL(response.headers().location, response.url()).pathname).toBe(
      "/docs"
    )
  })

  test("localized SDK page redirects to the English SDK page", async ({
    request,
  }) => {
    const response = await request.get("/es/docs/sdk", { maxRedirects: 0 })

    expect(response.status()).toBe(301)
    expect(
      new URL(response.headers().location, response.url()).pathname
    ).toBe("/docs/sdk")
  })

  test("/en/docs redirects to the canonical /docs", async ({ request }) => {
    const response = await request.get("/en/docs", { maxRedirects: 0 })

    expect(response.status()).toBe(301)
    expect(new URL(response.headers().location, response.url()).pathname).toBe(
      "/docs"
    )
  })

  test("trailing slashes still reach the section", async ({ request }) => {
    const response = await request.get("/docs/drivers/")

    expect(response.status()).toBe(200)
    const finalUrl = new URL(response.url())
    expect(finalUrl.pathname).toBe("/docs")
    expect(finalUrl.hash).toBe("#tag/drivers")
  })

  test("localized docs do not redirect back to their locale", async ({
    request,
  }) => {
    const headers = { "Accept-Language": "es-ES,es;q=0.9" }

    const canonical = await request.get("/docs", { headers })
    expect(canonical.status()).toBe(200)
    expect(new URL(canonical.url()).pathname).toBe("/docs")

    const index = await request.get("/es/docs", { headers })
    expect(index.status()).toBe(200)
    expect(new URL(index.url()).pathname).toBe("/docs")

    const section = await request.get("/es/docs/drivers", { headers })
    expect(section.status()).toBe(200)
    expect(new URL(section.url()).pathname).toBe("/docs")
    expect(new URL(section.url()).hash).toBe("#tag/drivers")
  })

  test("unknown sections are not redirected", async ({ request }) => {
    for (const path of ["/docs/unknown", "/docs/sdk/unknown"]) {
      const response = await request.get(path, { maxRedirects: 0 })
      expect(response.status(), path).toBe(404)
    }
  })

  test("any id under a known section redirects to that section", async ({
    request,
  }) => {
    const response = await request.get("/docs/drivers/no-longer-exists", {
      maxRedirects: 0,
    })

    expect(response.status()).toBe(301)
    expect(new URL(response.headers().location, response.url()).hash).toBe(
      "#tag/drivers"
    )
  })
})

test.describe("documentation pages", () => {
  // The Scalar page is heavy to compile on a cold dev server.
  test.slow()

  test("the API reference is served", async ({ request }) => {
    const response = await request.get("/docs")

    expect(response.status()).toBe(200)
    expect(response.headers()["content-type"]).toContain("text/html")
  })

  test("the SDK page is kept", async ({ request }) => {
    const response = await request.get("/docs/sdk")

    expect(response.status()).toBe(200)
    expect(await response.text()).toContain("SDK")
  })

  test("the OpenAPI description is served for Scalar", async ({ request }) => {
    const response = await request.get("/openapi.yaml")

    expect(response.status()).toBe(200)
    expect(response.headers()["content-type"]).toContain("application/yaml")
    expect(await response.text()).toContain("openapi: 3.0.3")
  })
})
