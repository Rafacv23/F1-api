import { readFile } from "node:fs/promises"
import path from "node:path"

export const dynamic = "force-static"

/** Serves the API description consumed by the Scalar reference at `/docs`. */
export async function GET() {
  const spec = await readFile(path.join(process.cwd(), "openapi.yaml"), "utf-8")

  return new Response(spec, {
    headers: {
      "Content-Type": "application/yaml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600",
    },
  })
}
