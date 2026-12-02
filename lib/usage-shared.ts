export type UsageStats = {
  updatedAt: string
  requestsPerMonth: number
  rowsReadPerDay: number
  activeDevelopers: number
  countries: number
}

export const USAGE_STAT_KEYS = [
  "requestsPerMonth",
  "rowsReadPerDay",
  "activeDevelopers",
  "countries",
] as const

export type UsageStatKey = (typeof USAGE_STAT_KEYS)[number]

// i18next uses the project's locale codes; Intl expects real language tags.
const INTL_LOCALES: Record<string, string> = {
  ch: "zh",
  jp: "ja",
}

export function intlLocale(locale: string): string {
  return INTL_LOCALES[locale] ?? locale
}

export function validateUsageStats(stats: UsageStats): UsageStats {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(stats.updatedAt) ||
    Number.isNaN(Date.parse(`${stats.updatedAt}T00:00:00Z`))
  ) {
    throw new Error(
      `Usage stats "updatedAt" must be a valid ISO date (YYYY-MM-DD), got "${stats.updatedAt}".`
    )
  }

  for (const key of USAGE_STAT_KEYS) {
    const value = stats[key]

    if (!Number.isFinite(value) || value < 0) {
      throw new Error(
        `Usage stats "${key}" must be a non-negative number, got "${value}".`
      )
    }
  }

  return stats
}

export function formatUsageNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(intlLocale(locale)).format(value)
}

export function formatUsageMonth(updatedAt: string, locale: string): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${updatedAt.slice(0, 10)}T00:00:00Z`))
}
