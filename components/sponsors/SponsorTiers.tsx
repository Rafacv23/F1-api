import Link from "next/link"
import initTranslations from "@/app/i18n"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { PARTNER_LEVEL, SPONSOR_TIERS, SPONSOR_URL } from "@/lib/sponsors"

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
          <li key={id}>
            <Card
              className={cn(
                "h-full border-slate-200/80 text-left shadow-xs transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800",
                level === PARTNER_LEVEL &&
                  "border-f1/50 ring-1 ring-f1/20 dark:border-f1/50"
              )}
            >
              <CardHeader className="p-5 pb-0">
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  {t(`tiers.${id}.name`)}
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-950 dark:text-white">
                  {`$${level}`}
                  <span className="ml-1 text-sm font-normal text-slate-500 dark:text-slate-400">
                    {t("per-month")}
                  </span>
                </p>
              </CardHeader>
              <CardContent className="p-5 pt-3">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {t(`tiers.${id}.description`)}
                </p>
              </CardContent>
            </Card>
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
