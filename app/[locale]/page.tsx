import Announcer from "@/components/home/Announcer"
import HomeBanner from "@/components/home/HomeBanner"

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  return (
    <main className="max-w-3xl mx-auto p-6 h-screen flex flex-col justify-center items-center">
      <HomeBanner locale={locale} />
      <Announcer />
    </main>
  )
}
