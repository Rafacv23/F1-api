import Script from "next/script"

// The publisher id is created in the EthicalAds dashboard after the site is
// accepted. While it is empty, no ad client is loaded and nothing renders.
const publisher = process.env.ETHICALADS_PUBLISHER?.trim()

export default function DocsAd() {
  if (!publisher) {
    return null
  }

  return (
    <aside
      aria-label="Advertisement"
      className="mx-auto w-full max-w-7xl px-6 pb-6"
    >
      <Script
        id="ethicalads-client"
        src="https://media.ethicalads.io/media/client/ethicalads.min.js"
        strategy="afterInteractive"
      />
      <div
        id="docs-ad"
        className="adaptive-css raised mx-auto max-w-xl"
        data-ea-publisher={publisher}
        data-ea-type="text"
      />
    </aside>
  )
}
