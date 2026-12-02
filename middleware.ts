import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { i18nRouter } from "next-i18n-router"
import i18nConfig from "./i18nConfig"
import { getLegacyDocsRedirect, isDocsPath } from "./lib/docs"
import { Ratelimit } from "@upstash/ratelimit"
import { Redis } from "@upstash/redis"

const upstashUrl = process.env.UPSTASH_REDIS_REST_URL
const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN
const ratelimit = (() => {
  if (!upstashUrl || !upstashToken) {
    return null
  }

  try {
    return new Ratelimit({
      redis: new Redis({
        url: upstashUrl,
        token: upstashToken,
      }),
      limiter: Ratelimit.fixedWindow(100, "10 m"),
      analytics: true,
    })
  } catch (error) {
    console.error("Failed to initialize Upstash rate limiter:", error)
    return null
  }
})()

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname.startsWith("/api")) {
    const forwardedFor = request.headers.get("x-forwarded-for")
    const clientIp = forwardedFor?.split(",")[0]?.trim()
    const ip = clientIp || request.ip || "anonymous"

    if (ratelimit) {
      try {
        const { success, limit, remaining, reset } = await ratelimit.limit(ip)

        if (!success) {
          return new NextResponse("Rate limit exceeded", {
            status: 429,
            headers: {
              "X-RateLimit-Limit": limit.toString(),
              "X-RateLimit-Remaining": remaining.toString(),
              "X-RateLimit-Reset": reset.toString(),
            },
          })
        }

        const response = NextResponse.next()
        response.headers.set("X-RateLimit-Limit", limit.toString())
        response.headers.set("X-RateLimit-Remaining", remaining.toString())
        response.headers.set("X-RateLimit-Reset", reset.toString())
        return response
      } catch (error) {
        console.error("Rate limiter failed in middleware:", error)
      }
    }

    return NextResponse.next()
  }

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
  matcher: ["/((?!api|static|.*\\..*|_next).*)", "/api/:path*"],
}
