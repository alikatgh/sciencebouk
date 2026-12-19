import { describe, expect, it } from "vitest"
import { coreResults } from "./coreResults"

describe("coreResults", () => {
  it("covers all 16 adjustable flagship equations with finite defaults", () => {
    const expectedIds = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]
    expect(Object.keys(coreResults).map(Number).sort((a, b) => a - b)).toEqual(expectedIds)

    expect(coreResults[1].compute({ a: 3, b: 4 })).toBe(5)
    expect(coreResults[2].compute({ x: 20, y: 5 })).toBeCloseTo(2, 6)
    expect(coreResults[4].compute({ m1: 3, m2: 7, r: 5 })).toBeCloseTo(0.84, 6)
    expect(coreResults[13].compute({ v: 0.6 })).toBeCloseTo(1.25, 6)
    expect(coreResults[15].compute({ p: 0.5 })).toBeCloseTo(1, 6)
    expect(coreResults[17].compute({ K: 100, T: 0.5, r: 0.05, sigma: 0.3 })).toBeGreaterThan(8)
  })

  it("guards singularities cleanly with NaN", () => {
    expect(coreResults[2].compute({ x: 0, y: 5 })).toBeNaN()
    expect(coreResults[4].compute({ m1: 3, m2: 7, r: 0 })).toBeNaN()
    expect(coreResults[10].compute({ flowSpeed: 2, viscosity: 0 })).toBeNaN()
    expect(coreResults[13].compute({ v: 1 })).toBeNaN()
    expect(coreResults[14].compute({ n: 2, L: 0 })).toBeNaN()
  })
})
