import { expect, test } from "@playwright/test"
import { readFileSync } from "node:fs"
import {
  USAGE_STAT_KEYS,
  formatUsageMonth,
  formatUsageNumber,
  validateUsageStats,
  type UsageStats,
} from "../lib/usage-shared"

const usage = validateUsageStats(
  JSON.parse(readFileSync("app/data/usage.json", "utf8")) as UsageStats
)

test.describe("landing page", () => {
  test("the hero invites to read the docs and star the repo", async ({
    request,
  }) => {
    const html = await (await request.get("/")).text()

    expect(html).toContain("F1 Api.")
    expect(html).toContain("Your free F1 API. Ready for development.")
    expect(html).toContain("Read the docs")
    expect(html).toContain("Star on GitHub")
    expect(html).toContain("https://github.com/Rafacv23/F1-api")
    expect(html).toContain("/docs")
  })

  test("shows the monthly usage figures from the data file", async ({
    request,
  }) => {
    const html = await (await request.get("/")).text()

    for (const key of USAGE_STAT_KEYS) {
      expect(html, key).toContain(formatUsageNumber(usage[key], "en"))
    }
    expect(html).toContain(formatUsageMonth(usage.updatedAt, "en"))
    expect(html).toContain("Last updated")
    expect(html).toContain("Requests per month")
    expect(html).toContain("Rows read per day")
    expect(html).toContain("Developers building")
    expect(html).toContain("Countries reached")
  })

  test("the landing invites sponsorship", async ({ request }) => {
    const html = await (await request.get("/")).text()

    expect(html).toContain("Keep the API free")
    expect(html).toContain("https://github.com/sponsors/Rafacv23")
  })

  test("has no ads", async ({ request }) => {
    const html = await (await request.get("/")).text()

    expect(html).not.toContain("adsbygoogle")
    expect(html).not.toContain("pagead2.googlesyndication.com")
    expect(html).not.toContain("ethicalads")
    expect(html).not.toContain("carbonads")
  })

  test("the new landing copy is translated", async ({ request }) => {
    const html = await (await request.get("/es")).text()

    expect(html).toContain("Api de F1 gratis. Lista para desarrollar.")
    expect(html).toContain("Leer la documentación")
    expect(html).toContain("Solicitudes al mes")
    expect(html).toContain("Filas leídas al día")
    expect(html).toContain("Mantén la API gratis")
    expect(html).toContain(formatUsageNumber(usage.requestsPerMonth, "es"))
    expect(html).toContain(formatUsageMonth(usage.updatedAt, "es"))
  })
})

test.describe("usage data", () => {
  test("rejects negative figures", () => {
    expect(() =>
      validateUsageStats({ ...usage, requestsPerMonth: -1 })
    ).toThrow(/requestsPerMonth/)
  })

  test("rejects an invalid update date", () => {
    expect(() =>
      validateUsageStats({ ...usage, updatedAt: "last month" })
    ).toThrow(/updatedAt/)
  })
})
