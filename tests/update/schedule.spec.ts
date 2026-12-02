import { test, expect } from "@playwright/test"
import { createRequire } from "node:module"

// Playwright's ESM loader hangs on Node 26 when a test imports a local ESM
// file, so load the pure module through require().
const requireModule = createRequire(import.meta.url)
const { selectSessions } = requireModule("../../lib/scrap/schedule.js")

// Seam 1: the calendar selection is pure. Tests drive the clock and the
// calendar directly, so every rule is checked without a browser or a DB.

const qatar = {
  Race_ID: "qatar_2026",
  Round: 22,
  Year: 2026,
  Race_Date: "2026-11-29",
  Race_Time: "16:00:00Z",
  Qualy_Date: "2026-11-28",
  Qualy_Time: "18:00:00Z",
  FP1_Date: "2026-11-27",
  FP1_Time: "13:30:00Z",
  FP2_Date: "2026-11-27",
  FP2_Time: "17:30:00Z",
  FP3_Date: "2026-11-28",
  FP3_Time: "14:00:00Z",
  Sprint_Qualy_Date: null,
  Sprint_Qualy_Time: null,
  Sprint_Race_Date: null,
  Sprint_Race_Time: null,
}

const china = {
  Race_ID: "chinese_2026",
  Round: 2,
  Year: 2026,
  Race_Date: "2026-03-15",
  Race_Time: "07:00:00Z",
  Qualy_Date: "2026-03-14",
  Qualy_Time: "07:00:00Z",
  FP1_Date: "2026-03-13",
  FP1_Time: "03:30:00Z",
  FP2_Date: null,
  FP2_Time: null,
  FP3_Date: null,
  FP3_Time: null,
  Sprint_Qualy_Date: "2026-03-13",
  Sprint_Qualy_Time: "07:30:00Z",
  Sprint_Race_Date: "2026-03-14",
  Sprint_Race_Time: "03:00:00Z",
}

const ALL_SESSIONS = ["fp1", "fp2", "fp3", "qualy", "sprint_qualy", "sprint_race", "race"]

const azerbaijan = {
  Race_ID: "azerbaijan_2026",
  Round: 15,
  Year: 2026,
  Race_Date: "2026-09-26",
  Race_Time: "11:00:00Z",
  Qualy_Date: "2026-09-25",
  Qualy_Time: "12:00:00Z",
  FP1_Date: "2026-09-24",
  FP1_Time: "08:30:00Z",
  FP2_Date: "2026-09-24",
  FP2_Time: "12:00:00Z",
  FP3_Date: "2026-09-25",
  FP3_Time: "08:30:00Z",
  Sprint_Qualy_Date: null,
  Sprint_Qualy_Time: null,
  Sprint_Race_Date: null,
  Sprint_Race_Time: null,
}

const completed = (raceId: string, sessions = ALL_SESSIONS) =>
  Object.fromEntries(sessions.map((session) => [session, new Set([raceId])]))

const bahrain = {
  Race_ID: "bahrain_2026",
  Round: 16,
  Year: 2026,
  Race_Date: "2026-10-04",
  Race_Time: null,
  Qualy_Date: "2026-10-03",
  Qualy_Time: "12:00:00Z",
  FP1_Date: "2026-10-02",
  FP1_Time: "08:30:00Z",
  FP2_Date: "2026-10-02",
  FP2_Time: "12:00:00Z",
  FP3_Date: "2026-10-03",
  FP3_Time: "08:30:00Z",
  Sprint_Qualy_Date: null,
  Sprint_Qualy_Time: null,
  Sprint_Race_Date: null,
  Sprint_Race_Time: null,
}

const sessions = (now: string, races: object[], done = {}) =>
  selectSessions({ now: new Date(now), races, completed: done }).map(
    (item: { session: string; raceId: string | null }) => `${item.session}:${item.raceId}`,
  )

test.describe("three-hour rule", () => {
  test("does not select a session before three hours have passed", () => {
    expect(sessions("2026-11-27T16:29:00Z", [qatar])).toEqual([])
  })

  test("selects a session once three hours have passed", () => {
    expect(sessions("2026-11-27T16:30:00Z", [qatar])).toEqual(["fp1:qatar_2026"])
  })

  test("skips a session that already has results", () => {
    expect(sessions("2026-11-27T16:30:00Z", [qatar], completed("qatar_2026", ["fp1"]))).toEqual([])
  })

  test("selects the whole weekend in calendar order, including sprints", () => {
    expect(sessions("2026-03-15T10:00:00Z", [china])).toEqual([
      "fp1:chinese_2026",
      "sprint_qualy:chinese_2026",
      "sprint_race:chinese_2026",
      "qualy:chinese_2026",
      "race:chinese_2026",
    ])
  })

  test("does nothing before the weekend starts, even with missing results", () => {
    expect(sessions("2026-11-26T12:00:00Z", [qatar])).toEqual([])
  })

  test("does nothing after the weekend, even with missing results", () => {
    expect(sessions("2026-12-02T12:00:00Z", [qatar])).toEqual([])
  })
})

test.describe("Monday re-scrape", () => {
  test("re-scrapes the race and both championships on the Monday after a GP", () => {
    expect(sessions("2026-11-30T12:00:00Z", [qatar], completed("qatar_2026"))).toEqual([
      "race:qatar_2026",
      "drivers_championship:null",
      "constructors_championship:null",
    ])
  })

  test("also re-scrapes the sprint on the Monday after a sprint GP", () => {
    expect(sessions("2026-03-16T12:00:00Z", [china], completed("chinese_2026"))).toEqual([
      "sprint_race:chinese_2026",
      "race:chinese_2026",
      "drivers_championship:null",
      "constructors_championship:null",
    ])
  })

  test("uses the Monday after a Saturday race", () => {
    expect(sessions("2026-09-28T12:00:00Z", [azerbaijan], completed("azerbaijan_2026"))).toEqual([
      "race:azerbaijan_2026",
      "drivers_championship:null",
      "constructors_championship:null",
    ])
  })

  test("re-scrapes the race even when the calendar has no race time", () => {
    expect(sessions("2026-10-05T12:00:00Z", [bahrain], completed("bahrain_2026"))).toEqual([
      "race:bahrain_2026",
      "drivers_championship:null",
      "constructors_championship:null",
    ])
  })
})
