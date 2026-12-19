import { afterEach, describe, expect, it } from "vitest"
import { getStreakSnapshot, recordStudyActivity, resetStudyStreakForTests } from "./streak"

afterEach(() => resetStudyStreakForTests())

describe("study streak tracker", () => {
  it("tracks consecutive days and preserves yesterday's streak before today's session", () => {
    recordStudyActivity("step", new Date(2026, 11, 17, 10, 0))
    recordStudyActivity("lesson", new Date(2026, 11, 18, 10, 0))

    // Morning of Dec 19 before studying: streak is still 2, not yet active today
    const morning = getStreakSnapshot(new Date(2026, 11, 19, 8, 0))
    expect(morning.currentStreak).toBe(2)
    expect(morning.longestStreak).toBe(2)
    expect(morning.activeToday).toBe(false)
    expect(morning.totalXp).toBe(60)

    // After studying on Dec 19: streak advances to 3
    const afternoon = recordStudyActivity("check", new Date(2026, 11, 19, 14, 0))
    expect(afternoon.currentStreak).toBe(3)
    expect(afternoon.activeToday).toBe(true)
    expect(afternoon.totalXp).toBe(75)
  })

  it("resets current streak after a missed day while keeping longestStreak", () => {
    recordStudyActivity("lesson", new Date(2026, 11, 10, 12, 0))
    recordStudyActivity("lesson", new Date(2026, 11, 11, 12, 0))
    recordStudyActivity("lesson", new Date(2026, 11, 12, 12, 0))

    const later = getStreakSnapshot(new Date(2026, 11, 15, 12, 0))
    expect(later.currentStreak).toBe(0)
    expect(later.longestStreak).toBe(3)
  })

  it("awards daily challenge XP once per day", () => {
    const day = new Date(2026, 11, 19, 12, 0)
    const first = recordStudyActivity("daily_challenge", day)
    expect(first.dailyChallengeDoneToday).toBe(true)
    expect(first.totalXp).toBe(35)

    const duplicate = recordStudyActivity("daily_challenge", day)
    expect(duplicate.totalXp).toBe(35)
  })
})
