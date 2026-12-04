import { SITE_NAME } from "@/lib/constants"
import Image from "next/image"
import Link from "next/link"
import { buttons } from "@/components/header/headerData"
import MobileHeader from "@/components/header/MobileHeader"
import DesktopHeader from "@/components/header/DesktopHeader"

export default function Header() {
  return (
    <header>
      <div className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:px-4">
        <div className="flex h-12 w-full max-w-6xl items-center justify-between gap-2 rounded-full border border-border bg-background/80 px-2.5 shadow-xs shadow-black/5 backdrop-blur-md sm:gap-4 sm:px-4">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 rounded-full px-1 py-1 transition-opacity hover:opacity-80"
          >
            <Image
              src="/logo.avif"
              alt={`${SITE_NAME} logo`}
              width={28}
              height={28}
              priority
              className="h-7 w-7 rounded-full"
            />
            <span className="whitespace-nowrap text-sm font-semibold tracking-tight sm:text-base">
              {SITE_NAME}
            </span>
          </Link>
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-0.5 lg:flex"
          >
            {buttons.map((button) => (
              <Link
                key={button.label}
                href={button.href}
                className="rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                {button.label}
              </Link>
            ))}
          </nav>
          <DesktopHeader />
          <MobileHeader />
        </div>
      </div>
    </header>
  )
}
