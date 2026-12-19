import { beforeEach, describe, expect, it } from "vitest"
import {
  REVIEW_QUEUE_STORAGE_KEY,
  getDueReviewCards,
  readReviewQueue,
  recordReviewResult,
} from "./reviewQueue"

describe("reviewQueue spaced repetition", () => {
  beforeEach(() => {
    localStorage.removeItem(REVIEW_QUEUE_STORAGE_KEY)
  })

  it("expands intervals across consecutive correct recalls and resets on a miss", () => {
    const day1 = new Date(2026, 11, 19)
    const first = recordReviewResult(1, true, day1)
    expect(first.streak).toBe(1)
    expect(first.nextReviewDate).toBe("2026-12-20")

    const second = recordReviewResult(1, true, new Date(2026, 11, 20))
    expect(second.streak).toBe(2)
    expect(second.nextReviewDate).toBe("2026-12-23")

    const miss = recordReviewResult(1, false, new Date(2026, 11, 23))
    expect(miss.streak).toBe(0)
    expect(miss.nextReviewDate).toBe("2026-12-23")
    expect(miss.attempts).toBe(3)
    expect(miss.correctCount).toBe(2)
  })

  it("returns due cards sorted with missed cards first", () => {
    const today = new Date(2026, 11, 19)
    recordReviewResult(37, true, new Date(2026, 11, 18)) // due Dec 19, streak 1
    recordReviewResult(1, false, today) // due Dec 19, streak 0
    recordReviewResult(5, true, today) // due Dec 20, not due yet

    const due = getDueReviewCards(readReviewQueue(), today)
    expect(due.map((c) => c.equationId)).toEqual([1, 37])
  })
})
