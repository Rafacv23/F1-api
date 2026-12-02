import Image from "next/image"
import Link from "next/link"
import initTranslations from "@/app/i18n"
import { SPONSOR_URL, getSponsorsAtLeast, type SponsorLevel } from "@/lib/sponsors"

export default async function SponsorLogos({
  locale,
  level,
  compact = false,
  showCta = true,
}: {
  locale: string
  level: SponsorLevel
  compact?: boolean
  showCta?: boolean
}) {
  const { t } = await initTranslations(locale, ["sponsors"])
  const sponsors = getSponsorsAtLeast(level)

  return (
    <section
      aria-labelledby="sponsor-logos-title"
      className={compact ? "text-center" : "w-full max-w-3xl text-center"}
    >
      <h2
        id="sponsor-logos-title"
        className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400"
      >
        {t("title")}
      </h2>
      {sponsors.length > 0 ? (
        <ul className="mt-3 flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
          {sponsors.map((sponsor) => (
            <li key={sponsor.name}>
              <Link
                href={sponsor.url}
                target="_blank"
                rel="noreferrer"
                title={sponsor.name}
                className="block opacity-80 transition hover:opacity-100"
              >
                <Image
                  src={sponsor.logo}
                  alt={`${sponsor.name} logo`}
                  width={160}
                  height={48}
                  className="h-10 w-auto object-contain"
                  loading="lazy"
                />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {t("invite")}
        </p>
      )}
      {showCta && (
        <Link
          href={SPONSOR_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-block text-sm font-medium text-f1 hover:underline"
        >
          {t("cta")} →
        </Link>
      )}
    </section>
  )
}
