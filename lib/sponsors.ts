import sponsorsData from "@/app/data/sponsors.json"
import {
  getSponsorsAtLeast as selectSponsors,
  validateSponsors,
  type Sponsor,
} from "./sponsors-shared"

export {
  BACKER_LEVEL,
  PARTNER_LEVEL,
  SPONSOR_TIERS,
  SPONSOR_URL,
  SUPPORTER_LEVEL,
} from "./sponsors-shared"
export type {
  Sponsor,
  SponsorLevel,
  SponsorTierId,
} from "./sponsors-shared"

export const sponsors: Sponsor[] = validateSponsors(
  sponsorsData.sponsors as Sponsor[]
)

export function getSponsorsAtLeast(level: number): Sponsor[] {
  return selectSponsors(sponsors, level)
}
