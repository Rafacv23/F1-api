import { defineConfig } from "@playwright/test"

// API-only suite: tests use the `request` fixture, so one project is enough.
export default defineConfig({
  testDir: "./tests",
  // Platform-independent snapshot names (API JSON is the same on every OS).
  snapshotPathTemplate: "{testDir}/__snapshots__/{testFileName}/{arg}{ext}",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL: "http://localhost:3100",
    trace: "on-first-retry",
  },
  webServer: {
    // Own port so a regular `npm run dev` (with the rate limiter on) is never reused.
    command: "npm run dev -- -p 3100",
    url: "http://localhost:3100/api/seasons",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // Disable the Upstash rate limiter so the suite isn't throttled (and doesn't hit prod Redis).
    env: {
      UPSTASH_REDIS_REST_URL: "",
      UPSTASH_REDIS_REST_TOKEN: "",
      PURGE_SECRET: "test-purge-secret",
    },
  },
})
