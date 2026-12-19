import { describe, expect, it } from "vitest"
import { fallbackEquationManifest } from "./equationManifest"
import { prerequisites } from "./prerequisites"
import { getConceptCheck } from "./conceptChecks"
import {
  getDailyChallengeEquation,
  getFollowUpEquations,
  getLearningPathsWithProgress,
  getNextEquationRecommendation,
  learningPaths,
} from "./learningPaths"

const manifestIds = new Set(fallbackEquationManifest.map((eq) => eq.id))

describe("learningPaths", () => {
  it("references only valid equations without duplicates inside any path", () => {
    for (const path of learningPaths) {
      expect(path.equationIds.length).toBeGreaterThanOrEqual(6)
      expect(new Set(path.equationIds).size).toBe(path.equationIds.length)
      for (const id of path.equationIds) {
        expect(manifestIds.has(id)).toBe(true)
      }
    }
  })

  it("orders prerequisites before dependent equations inside each path", () => {
    for (const path of learningPaths) {
      const indexById = new Map(path.equationIds.map((id, idx) => [id, idx]))
      for (const id of path.equationIds) {
        const prereqs = prerequisites[id] ?? []
        for (const pre of prereqs) {
          const preIndex = indexById.get(pre.id)
          if (preIndex !== undefined) {
            expect(preIndex).toBeLessThan(indexById.get(id)!)
          }
        }
      }
    }
  })

  it("computes per-path progress and next equation accurately", () => {
    const completed = new Set([1, 2])
    const progress = getLearningPathsWithProgress(completed)
    const foundations = progress.find((p) => p.slug === "foundations")!
    expect(foundations.completedCount).toBe(2)
    expect(foundations.totalCount).toBe(6)
    expect(foundations.percent).toBe(33)
    expect(foundations.nextEquation?.id).toBe(3)
  })

  it("recommends the next uncompleted step in a learning path", () => {
    const next = getNextEquationRecommendation(1, new Set([1]))
    expect(next).toEqual({
      id: 2,
      title: "Logarithms",
      reason: "Next in Foundations of Math & Motion",
    })
  })

  it("falls back to direct follow-up equations when not inside a focused path", () => {
    const followUps = getFollowUpEquations(15)
    expect(followUps.some((eq) => eq.id === 24)).toBe(true)
    const next = getNextEquationRecommendation(29, new Set([29]))
    expect(next?.id).toBe(49)
    expect(next?.reason).toBe("Builds directly on this idea")
  })

  it("rotates deterministic daily challenges with valid concept checks", () => {
    const day1 = getDailyChallengeEquation(new Date(2026, 11, 19))
    const day2 = getDailyChallengeEquation(new Date(2026, 11, 20))
    expect(day1.id).not.toBe(day2.id)
    expect(getConceptCheck(day1.id)).not.toBeNull()
    expect(getConceptCheck(day2.id)).not.toBeNull()
  })
})
