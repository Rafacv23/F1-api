import { test, expect } from "@playwright/test"
import { CURRENT_YEAR } from "../lib/constants"

test("home banner shows the last GP with race results", async ({ request }) => {
  const { races } = await (await request.get("/api/current")).json()

  // Walk back from the last round until one has race results.
  let last
  for (const { round } of [...races].reverse()) {
    const response = await request.get(`/api/${CURRENT_YEAR}/${round}/race`)
    if (response.ok()) {
      last = (await response.json()).races
      break
    }
  }
  expect(last, "no round with race results this season").toBeTruthy()

  const html = await (await request.get("/")).text()
  expect(html).toContain(`Data updated after the ${last.raceName}`)
  expect(html).toContain(`/api/${CURRENT_YEAR}/${last.round}/race`)
})
