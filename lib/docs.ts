import i18nConfig from "@/i18nConfig"

type DocsSection =
  | "circuits"
  | "drivers"
  | "races"
  | "results"
  | "seasons"
  | "standings"
  | "teams"

/**
 * Old documentation sections and the Scalar tag they redirect to.
 * `results` and `races` used to be two pages but document the same Scalar tag.
 */
const TAG_BY_SECTION: Record<DocsSection, string> = {
  circuits: "circuits",
  drivers: "drivers",
  races: "races",
  results: "races",
  seasons: "seasons",
  standings: "standings",
  teams: "teams",
}

const isDocsSection = (value: string): value is DocsSection =>
  value in TAG_BY_SECTION

/**
 * Returns the 301 destination for a legacy documentation URL, or `null` when the
 * path is not a legacy docs URL (and should be handled by Next).
 *
 * - `/docs/<section>` and `/docs/<section>/<id>` -> `/docs#tag/<section>`
 * - `/docs` and `/docs/sdk` are kept as is.
 * - Localized copies (`/es/docs/...`) redirect to the English-only reference.
 */
export function getLegacyDocsRedirect(pathname: string): string | null {
  const segments = pathname.split("/").filter(Boolean)
  if (segments.length === 0) return null

  const hasLocale = (i18nConfig.locales as readonly string[]).includes(
    segments[0]
  )
  if (hasLocale) segments.shift()

  const isLocalized = hasLocale && segments.length > 0
  if (segments[0] !== "docs") return null

  const rest = segments.slice(1)

  if (rest.length === 0) {
    return isLocalized ? "/docs" : null
  }

  if (rest[0] === "sdk") {
    return isLocalized ? "/docs/sdk" : null
  }

  if (!isDocsSection(rest[0])) return null

  // Old sub-endpoint pages (`/docs/<section>/<id>`) redirect to their section.
  // There is no need to keep a list of the old ids: the whole shape is legacy.
  if (rest.length <= 2) {
    return `/docs#tag/${TAG_BY_SECTION[rest[0]]}`
  }

  return null
}

/**
 * Whether this is the canonical (unprefixed) documentation path. The docs
 * reference lives only in English, so middleware rewrites these paths to the
 * `en` locale instead of letting the i18n router add a locale prefix.
 */
export function isDocsPath(pathname: string): boolean {
  return pathname === "/docs" || pathname.startsWith("/docs/")
}
