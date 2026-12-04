import SponsorLogos from "@/components/sponsors/SponsorLogos"
import SponsorTiers from "@/components/sponsors/SponsorTiers"
import initTranslations from "@/app/i18n"
import { PARTNER_LEVEL } from "@/lib/sponsors"
import Reveal from "./Reveal"
import SectionHeading from "./SectionHeading"

export default async function SponsorSection({ locale }: { locale: string }) {
  const { t } = await initTranslations(locale, ["home"])

  return (
    <section
      aria-labelledby="sponsor-section-title"
      className="flex w-full max-w-3xl flex-col items-center"
    >
      <Reveal>
        <SectionHeading
          id="sponsor-section-title"
          title={t("sponsor.title")}
          subtitle={t("sponsor.subtitle")}
        />
      </Reveal>

      <Reveal delay={0.08} className="mt-8 flex w-full justify-center">
        <SponsorLogos locale={locale} level={PARTNER_LEVEL} showCta={false} />
      </Reveal>

      <Reveal delay={0.14} className="mt-10 w-full">
        <SponsorTiers locale={locale} />
      </Reveal>
    </section>
  )
}
