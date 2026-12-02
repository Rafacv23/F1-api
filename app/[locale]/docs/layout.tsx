import DocsAd from "@/components/docs/DocsAd"

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="pt-28">
      <DocsAd />
      {children}
    </div>
  )
}
