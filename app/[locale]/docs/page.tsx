import ApiReference from "@/components/docs/ApiReference"
import SponsorLogos from "@/components/sponsors/SponsorLogos"
import { SITE_NAME } from "@/lib/constants"
import { PARTNER_LEVEL } from "@/lib/sponsors"
import { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: `API Reference | ${SITE_NAME}`,
  description: `Browse every endpoint, parameter and response of ${SITE_NAME}.`,
}

export default function Docs() {
  return (
    <main className="pt-28">
      <div className="mx-auto max-w-7xl px-6 pb-6">
        <SponsorLogos locale="en" level={PARTNER_LEVEL} compact />
      </div>
      <div className="mx-auto flex max-w-7xl justify-end px-6 pb-4">
        <Link
          href="/docs/sdk"
          className="text-sm text-slate-500 hover:text-black dark:text-slate-300 dark:hover:text-white hover:transition-colors"
        >
          Looking for the SDK?
        </Link>
      </div>
      <ApiReference />
    </main>
  )
}
