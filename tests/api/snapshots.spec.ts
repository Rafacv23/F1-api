import { test, expect } from "@playwright/test"

// Full-JSON snapshots of historical (2024 and earlier) responses: a safety net for refactors.
// current/* is deliberately excluded (its data changes; shape is covered elsewhere).
// Lists ordered by id (drivers, teams) or desc (seasons) shift when rows are added; circuits has no ORDER BY.
// Regenerate after a data insert that legitimately changes these: `npx playwright test snapshots --update-snapshots`.
const paths = [
  "/api/seasons",
  "/api/seasons?limit=5&offset=10",
  "/api/drivers",
  "/api/drivers?limit=5&offset=100",
  "/api/drivers/alonso",
  "/api/teams",
  "/api/teams?limit=5&offset=20",
  "/api/teams/ferrari",
  "/api/circuits",
  "/api/circuits?limit=5&offset=10",
  "/api/circuits/monza",
  "/api/2024",
  "/api/2024?limit=3&offset=2",
  "/api/2024?timezone=Europe/Madrid",
  "/api/2024/circuits",
  "/api/2024/drivers",
  "/api/2024/drivers/alonso",
  "/api/2024/teams",
  "/api/2024/teams/ferrari",
  "/api/2024/teams/ferrari/drivers",
  "/api/2024/drivers-championship",
  "/api/2024/constructors-championship",
  "/api/2024/compare/alonso/sainz",
  "/api/2024/3",
  "/api/2024/3?timezone=Europe/Madrid",
  "/api/2024/3/fp1",
  "/api/2024/3/fp1?timezone=Europe/Madrid",
  "/api/2024/3/fp2",
  "/api/2024/3/fp2?timezone=Europe/Madrid",
  "/api/2024/3/fp3",
  "/api/2024/3/fp3?limit=5&offset=5",
  "/api/2024/3/fp3?timezone=Europe/Madrid",
  "/api/2024/3/qualy",
  "/api/2024/3/qualy?limit=5&offset=5",
  "/api/2024/3/qualy?timezone=Europe/Madrid",
  "/api/2024/3/race",
  "/api/2024/3/race?limit=5&offset=5",
  "/api/2024/3/race?timezone=Europe/Madrid",
  "/api/2024/5/fp1",
  "/api/2024/5/sprint/qualy",
  "/api/2024/5/sprint/qualy?timezone=Europe/Madrid",
  "/api/2024/5/sprint/race",
  "/api/2024/5/sprint/race?limit=3&offset=1",
  "/api/2023",
  "/api/2023/22/race",
  "/api/2023/drivers-championship",
]

for (const path of paths) {
  test(`snapshot ${path}`, async ({ request }) => {
    const response = await request.get(path)
    expect(response.status()).toBe(200)

    const data = await response.json()
    // `url` echoes the request, so it depends on the test host: keep only path + query.
    const { pathname, search } = new URL(data.url)
    data.url = pathname + search

    expect(JSON.stringify(data, null, 2)).toMatchSnapshot(
      path.replace(/^\/api\//, "") + ".json"
    )
  })
}
