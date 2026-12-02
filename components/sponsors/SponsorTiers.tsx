import Link from "next/link"
import initTranslations from "@/app/i18n"
import { SPONSOR_TIERS, SPONSOR_URL } from "@/lib/sponsors"

export default async function SponsorTiers({ locale }: { locale: string }) {
  const { t } = await initTranslations(locale, ["sponsors"])

  return (
    <section
      aria-labelledby="sponsor-tiers-title"
      className="w-full max-w-3xl"
    >
      <h2
        id="sponsor-tiers-title"
        className="text-center text-lg font-semibold dark:text-slate-100"
      >
        {t("tiers-title")}
      </h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-3">
        {SPONSOR_TIERS.map(({ level, id }) => (
          <li
            key={id}
            className="rounded-xl border border-slate-200 p-5 text-left dark:border-slate-700"
          >
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
              {t(`tiers.${id}.name`)}
            </p>
            <p className="mt-1 text-2xl font-bold dark:text-slate-100">
              {`$${level}`}
              <span className="ml-1 text-sm font-normal text-slate-500 dark:text-slate-400">
                {t("per-month")}
              </span>
            </p>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {t(`tiers.${id}.description`)}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-center">
        <Link
          href={SPONSOR_URL}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium text-f1 hover:underline"
        >
          {t("cta")} →
        </Link>
      </p>
    </section>
  )
}
