import { SITE_URL } from "./constants"
import {
  BACKER_LEVEL,
  SPONSOR_URL,
  getSponsorsAtLeast,
  type Sponsor,
} from "./sponsors-shared"

function escapeAttribute(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
}

export function renderSponsorList(sponsors: Sponsor[]) {
  const featured = getSponsorsAtLeast(sponsors, BACKER_LEVEL)

  if (featured.length === 0) {
    return `No sponsors yet. [Become the first one](${SPONSOR_URL}).`
  }

  return featured
    .map((sponsor) => {
      const logo = new URL(sponsor.logo, SITE_URL).href
      return `<a href="${escapeAttribute(sponsor.url)}" title="${escapeAttribute(
        sponsor.name
      )}"><img src="${escapeAttribute(logo)}" height="40" alt="${escapeAttribute(
        sponsor.name
      )} logo"></a>`
    })
    .join("\n")
}
