// Purges the live CDN cache after a successful insert. The update task calls
// this once per written session; a failed purge is reported at the end of the
// run so GitHub alerts without losing the sessions that are still due.
const TIMEOUT_MS = 10_000

export const purgeCache = async ({ url, secret }) => {
  // Local runs don't need a deployed endpoint: without PURGE_URL there is
  // nothing to purge. In CI the workflow always sets it.
  if (!url) return false
  if (!secret) throw new Error("PURGE_SECRET is required when PURGE_URL is set")

  const response = await fetch(url, {
    method: "POST",
    headers: { authorization: `Bearer ${secret}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) {
    const body = await response.text().catch(() => "")
    throw new Error(`cache purge failed: ${response.status}${body ? ` ${body}` : ""}`)
  }
  return true
}
