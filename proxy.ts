import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { i18nRouter } from "next-i18n-router"
import i18nConfig from "./i18nConfig"
import { getLegacyDocsRedirect, isDocsPath } from "./lib/docs"

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  const docsRedirect = getLegacyDocsRedirect(pathname)
  if (docsRedirect) {
    return NextResponse.redirect(new URL(docsRedirect, request.url), 301)
  }

  // The reference is English-only: never let the i18n router prefix `/docs`
  // with the visitor's locale, or localized docs URLs would ping-pong forever.
  if (isDocsPath(pathname)) {
    const rewriteUrl = new URL(`/en${pathname}`, request.url)
    rewriteUrl.search = request.nextUrl.search
    return NextResponse.rewrite(rewriteUrl)
  }

  return i18nRouter(request, i18nConfig)
}

export const config = {
  // /api is rate-limited by the Vercel Firewall, so the proxy never runs there.
  matcher: ["/((?!api|static|.*\\..*|_next).*)"],
}
