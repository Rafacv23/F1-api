import PageNav from "@/components/navs/PageNav"

export default function DocsIdLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div className="flex md:flex-row gap-6 justify-center w-full">
      {children}
      <PageNav />
    </div>
  )
}
