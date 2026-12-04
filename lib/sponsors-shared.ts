export const SUPPORTER_LEVEL = 5
export const BACKER_LEVEL = 50
export const PARTNER_LEVEL = 250

export type SponsorLevel =
  | typeof SUPPORTER_LEVEL
  | typeof BACKER_LEVEL
  | typeof PARTNER_LEVEL

export type Sponsor = {
  name: string
  logo: string
  url: string
  level: number
}

export const SPONSOR_URL = "https://github.com/sponsors/Rafacv23"

export const SPONSOR_TIERS = [
  { level: SUPPORTER_LEVEL, id: "supporter" },
  { level: BACKER_LEVEL, id: "backer" },
  { level: PARTNER_LEVEL, id: "partner" },
] as const

export type SponsorTierId = (typeof SPONSOR_TIERS)[number]["id"]

export function validateSponsors(sponsors: Sponsor[]): Sponsor[] {
  for (const sponsor of sponsors) {
    if (!Number.isFinite(sponsor.level) || sponsor.level <= 0) {
      throw new Error(
        `Sponsor level for "${sponsor.name}" must be a positive number.`
      )
    }
    if (!sponsor.logo.startsWith("/")) {
      throw new Error(
        `Sponsor logo for "${sponsor.name}" must be a public path starting with "/".`
      )
    }
    if (!sponsor.url.startsWith("https://")) {
      throw new Error(
        `Sponsor URL for "${sponsor.name}" must start with https://.`
      )
    }
  }

  return sponsors
}

export function getSponsorsAtLeast(
  sponsors: Sponsor[],
  level: number
): Sponsor[] {
  return sponsors
    .filter((sponsor) => sponsor.level >= level)
    .sort((a, b) => b.level - a.level || a.name.localeCompare(b.name))
}
