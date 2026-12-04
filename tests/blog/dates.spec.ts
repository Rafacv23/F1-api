import { test, expect } from "@playwright/test"

// Article dates are "DD-MM-YYYY" in the frontmatter and are shown long-form.

test("an article page shows its date long-form", async ({ request }) => {
  const response = await request.get("/blog/dev-blog-01")
  expect(response.status()).toBe(200)
  expect(await response.text()).toContain("December 17th 2024")
})

test("the blog lists articles newest first, with long-form dates", async ({
  request,
}) => {
  const response = await request.get("/blog")
  expect(response.status()).toBe(200)
  const html = await response.text()

  const newest = html.indexOf("December 3rd 2026")
  const older = html.indexOf("March 28th 2026")
  const oldest = html.indexOf("December 17th 2024")
  expect(newest).toBeGreaterThan(-1)
  expect(newest).toBeLessThan(older)
  expect(older).toBeLessThan(oldest)
})
