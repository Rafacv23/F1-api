import { createHash, timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"
import { invalidateByTag } from "@vercel/functions"
import { LIVE_CACHE_TAG } from "@/lib/utils"

const digest = (value: string) => createHash("sha256").update(value).digest()

// Marks every live response (current/* and the season in progress) stale on
// Vercel's CDN. Called by the data-update job right after inserting.
export async function POST(request: Request) {
  const secret = process.env.PURGE_SECRET
  const given = request.headers.get("authorization") ?? ""
  if (!secret || !timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  await invalidateByTag(LIVE_CACHE_TAG)
  return NextResponse.json({ purged: [LIVE_CACHE_TAG] })
}
