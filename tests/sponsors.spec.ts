import { expect, test } from "@playwright/test"
import { readFileSync } from "node:fs"
import { renderSponsorList } from "../lib/sponsors-readme"
import {
  PARTNER_LEVEL,
  validateSponsors,
  type Sponsor,
} from "../lib/sponsors-shared"

const sponsorsData = JSON.parse(
  readFileSync("app/data/sponsors.json", "utf8")
) as { sponsors: Sponsor[] }
const sponsors: Sponsor[] = sponsorsData.sponsors
const onLanding = sponsors.filter((sponsor) => sponsor.level >= PARTNER_LEVEL)

function hasSponsorKey(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.some(hasSponsorKey)
  }
  if (value && typeof value === "object") {
    return Object.entries(value).some(
      ([key, child]) => /sponsor/i.test(key) || hasSponsorKey(child)
    )
  }
  return false
}

test.describe("sponsors on the website", () => {
  test("the landing page describes the three sponsorship tiers", async ({
    request,
  }) => {
    const html = await (await request.get("/")).text()

    expect(html).toMatch(/\$5(?!\d)/)
    expect(html).toMatch(/\$50(?!\d)/)
    expect(html).toMatch(/\$250(?!\d)/)
    expect(html).toContain("Supporter")
    expect(html).toContain("Backer")
    expect(html).toContain("Partner")
    expect(html).toContain("per month")
    expect(html).toContain("Your name on the GitHub Sponsors page.")
    expect(html).toContain("Your logo in the README.")
    expect(html).toContain(
      "Your logo on the landing page, in the documentation and in the README."
    )
    expect(html).toContain("https://github.com/sponsors/Rafacv23")
  })

  test("the sponsorship copy is translated", async ({ request }) => {
    const html = await (await request.get("/es")).text()

    expect(html).toContain("Niveles de patrocinio")
    expect(html).toContain("Hazte patrocinador")
    expect(html).toContain(
      "Tu logo en la landing, en la documentación y en el README."
    )
  })

  test("the landing page shows the $250 sponsors or an invitation", async ({
    request,
  }) => {
    const html = await (await request.get("/")).text()

    if (onLanding.length === 0) {
      expect(html).toContain("No sponsors yet.")
      return
    }

    for (const sponsor of onLanding) {
      expect(html).toContain(sponsor.name)
      expect(html).toContain(sponsor.url)
    }
  })

  test("the documentation shows the $250 sponsors or an invitation", async ({
    request,
  }) => {
    // The Scalar reference is heavy to compile on a cold dev server.
    test.slow()
    const html = await (await request.get("/docs")).text()

    if (onLanding.length === 0) {
      expect(html).toContain("No sponsors yet.")
      return
    }

    for (const sponsor of onLanding) {
      expect(html).toContain(sponsor.name)
      expect(html).toContain(sponsor.url)
    }
  })
})

test.describe("sponsors in the README", () => {
  test("the README describes the three sponsorship tiers", async () => {
    const readme = readFileSync("README.md", "utf8")

    expect(readme).toMatch(/\$5(?!\d)/)
    expect(readme).toMatch(/\$50(?!\d)/)
    expect(readme).toMatch(/\$250(?!\d)/)
    expect(readme).toContain("Your name on the GitHub Sponsors page.")
    expect(readme).toContain("Your logo in the README.")
    expect(readme).toContain(
      "Your logo on the landing page, in the documentation and in the README."
    )
    expect(readme).toContain("https://github.com/sponsors/Rafacv23")
    expect(readme).toContain("app/data/sponsors.json")
  })

  test("the README sponsor block is in sync with the data file", async () => {
    const readme = readFileSync("README.md", "utf8")

    expect(readme).toContain(renderSponsorList(sponsors))
  })
})

test.describe("README sponsor list generator", () => {
  const fixture: Sponsor[] = [
    {
      name: "Supporter",
      logo: "/sponsors/supporter.svg",
      url: "https://a.dev",
      level: 5,
    },
    {
      name: "Backer",
      logo: "/sponsors/backer.svg",
      url: "https://b.dev",
      level: 50,
    },
    {
      name: "Custom",
      logo: "/sponsors/custom.svg",
      url: "https://d.dev",
      level: 100,
    },
    {
      name: "Partner",
      logo: "/sponsors/partner.svg",
      url: "https://c.dev",
      level: 250,
    },
  ]

  test("lists only $50+ sponsors with absolute logo URLs, highest first", () => {
    const list = renderSponsorList(fixture)

    expect(list).not.toContain("Supporter")
    expect(list).toContain("Backer")
    expect(list).toContain("Custom")
    expect(list).toContain("Partner")
    expect(list).toContain("https://b.dev")
    expect(list).toContain("https://f1api.dev/sponsors/backer.svg")
    expect(list.indexOf("Partner")).toBeLessThan(list.indexOf("Custom"))
    expect(list.indexOf("Custom")).toBeLessThan(list.indexOf("Backer"))
  })

  test("accepts custom monthly amounts between the advertised tiers", () => {
    const custom = [
      {
        name: "Custom",
        logo: "/sponsors/custom.svg",
        url: "https://d.dev",
        level: 100,
      },
    ]

    expect(validateSponsors(custom)).toEqual(custom)
  })

  test("returns a sponsor invitation when everyone is below $50", () => {
    const list = renderSponsorList(fixture.slice(0, 1))

    expect(list).toContain("No sponsors yet.")
    expect(list).toContain("https://github.com/sponsors/Rafacv23")
  })
})

test.describe("sponsors and the API", () => {
  test("no API response includes sponsor data", async ({ request }) => {
    for (const path of ["/api/seasons", "/api/drivers", "/api/circuits"]) {
      const response = await request.get(path)
      expect(response.ok(), path).toBe(true)
      expect(hasSponsorKey(await response.json()), path).toBe(false)
    }
  })
})
