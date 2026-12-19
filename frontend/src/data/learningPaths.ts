import { fallbackEquationManifest, type EquationSummary } from "./equationManifest"
import { prerequisites } from "./prerequisites"
import { getConceptCheck } from "./conceptChecks"

export interface LearningPath {
  slug: string
  title: string
  subtitle: string
  level: "Foundations" | "Intermediate" | "Advanced"
  accent: string
  equationIds: number[]
}

export interface LearningPathProgress extends LearningPath {
  completedCount: number
  totalCount: number
  percent: number
  nextEquation: EquationSummary | null
  equations: EquationSummary[]
}

export interface EquationRecommendation {
  id: number
  title: string
  reason: string
}

const equationById = new Map<number, EquationSummary>(
  fallbackEquationManifest.map((eq) => [eq.id, eq]),
)

/**
 * Curated cumulative learning tracks built on top of the canonical 81-equation
 * library. Every path sequences concepts so foundations precede the ideas that
 * depend on them (verified by learningPaths.test.ts).
 */
export const learningPaths: LearningPath[] = [
  {
    slug: "foundations",
    title: "Foundations of Math & Motion",
    subtitle: "Start from geometry and change, then see how forces and energy move the physical world.",
    level: "Foundations",
    accent: "#315cdd",
    equationIds: [1, 2, 3, 34, 35, 4],
  },
  {
    slug: "modern-ai",
    title: "How Modern AI Works",
    subtitle: "Build intuition from entropy and Bayes' theorem to softmax, gradient descent, and Transformers.",
    level: "Intermediate",
    accent: "#167c66",
    equationIds: [2, 15, 21, 24, 23, 3, 22, 1, 80, 76, 25],
  },
  {
    slug: "waves-quantum",
    title: "Waves, Light & Quantum",
    subtitle: "Connect standing waves and Fourier harmonics to Maxwell's fields and quantum wave functions.",
    level: "Intermediate",
    accent: "#7c3aed",
    equationIds: [5, 9, 11, 14, 43, 41, 42],
  },
  {
    slug: "probability-data",
    title: "Probability & Uncertainty",
    subtitle: "Understand bell curves, regression, hypothesis testing, and random processes.",
    level: "Foundations",
    accent: "#0d9488",
    equationIds: [8, 58, 61, 59, 60, 62, 21, 63],
  },
  {
    slug: "markets-strategy",
    title: "Markets, Growth & Strategy",
    subtitle: "Trace compound growth, inflation, equilibrium, game theory, and options pricing.",
    level: "Intermediate",
    accent: "#b45309",
    equationIds: [2, 51, 54, 52, 55, 56, 17],
  },
  {
    slug: "landmark-17",
    title: "17 Equations That Changed the World",
    subtitle: "The complete canonical atlas of bespoke visual labs, from Pythagoras to Black-Scholes.",
    level: "Advanced",
    accent: "#1e3a8a",
    equationIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17],
  },
]

export function getLearningPath(slug: string): LearningPath | null {
  return learningPaths.find((path) => path.slug === slug) ?? null
}

export function getLearningPathsWithProgress(
  completedIds: Set<number>,
): LearningPathProgress[] {
  return learningPaths.map((path) => {
    const equations = path.equationIds
      .map((id) => equationById.get(id))
      .filter((eq): eq is EquationSummary => Boolean(eq))
    const completedCount = equations.reduce(
      (count, eq) => count + (completedIds.has(eq.id) ? 1 : 0),
      0,
    )
    const totalCount = equations.length
    const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0
    const nextEquation = equations.find((eq) => !completedIds.has(eq.id)) ?? equations[0] ?? null
    return {
      ...path,
      completedCount,
      totalCount,
      percent,
      nextEquation,
      equations,
    }
  })
}

/**
 * Find the equations that directly build on `equationId` (reverse prerequisite graph).
 */
export function getFollowUpEquations(equationId: number): EquationSummary[] {
  const results: EquationSummary[] = []
  for (const [rawId, prereqs] of Object.entries(prerequisites)) {
    if (prereqs.some((pre) => pre.id === equationId)) {
      const eq = equationById.get(Number(rawId))
      if (eq) results.push(eq)
    }
  }
  return results.sort((a, b) => a.id - b.id)
}

/**
 * Recommend the best next lesson after `currentId`, prioritizing:
 * 1. The next uncompleted step in a curated learning path containing `currentId`
 * 2. An uncompleted equation that directly builds on `currentId`
 * 3. The next sequential uncompleted equation in the full atlas
 */
export function getNextEquationRecommendation(
  currentId: number,
  completedIds: Set<number>,
): EquationRecommendation | null {
  // 1. Next uncompleted item in the first focused path containing currentId
  for (const path of learningPaths) {
    const idx = path.equationIds.indexOf(currentId)
    if (idx === -1) continue
    for (let i = idx + 1; i < path.equationIds.length; i += 1) {
      const candidateId = path.equationIds[i]
      if (!completedIds.has(candidateId)) {
        const eq = equationById.get(candidateId)
        if (eq) {
          return { id: eq.id, title: eq.title, reason: `Next in ${path.title}` }
        }
      }
    }
  }

  // 2. Direct follow-up that builds on this equation
  for (const followUp of getFollowUpEquations(currentId)) {
    if (!completedIds.has(followUp.id)) {
      return { id: followUp.id, title: followUp.title, reason: "Builds directly on this idea" }
    }
  }

  // 3. Next sequential uncompleted equation
  const currentIdx = fallbackEquationManifest.findIndex((eq) => eq.id === currentId)
  for (let offset = 1; offset < fallbackEquationManifest.length; offset += 1) {
    const candidate = fallbackEquationManifest[(Math.max(0, currentIdx) + offset) % fallbackEquationManifest.length]
    if (candidate && !completedIds.has(candidate.id)) {
      return { id: candidate.id, title: candidate.title, reason: "Next in the atlas" }
    }
  }

  return null
}

// High-impact rotation pool for Daily Challenges (every entry has a curated concept check).
const DAILY_CHALLENGE_POOL = [
  1, 4, 2, 3, 34, 35, 15, 21, 5, 8, 9, 13, 14, 51, 23, 24, 25, 12, 16, 17, 7, 6, 11, 37, 46, 61, 70, 72,
].filter((id) => equationById.has(id) && getConceptCheck(id) !== null)

function localDayNumber(date: Date): number {
  const utcDay = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  return Math.floor(utcDay / 86_400_000)
}

export function readCompletedEquationIdsFromStorage(): Set<number> {
  const completed = new Set<number>()
  if (typeof localStorage === "undefined") return completed
  for (const eq of fallbackEquationManifest) {
    try {
      const raw = localStorage.getItem(`eq-progress-${eq.id}`)
      if (!raw) continue
      const parsed = JSON.parse(raw) as { completed?: boolean }
      if (parsed.completed) completed.add(eq.id)
    } catch {
      // Ignore malformed storage entries.
    }
  }
  return completed
}

export function getDailyChallengeEquation(date = new Date()): EquationSummary {
  const pool = DAILY_CHALLENGE_POOL.length > 0 ? DAILY_CHALLENGE_POOL : [1]
  const index = ((localDayNumber(date) % pool.length) + pool.length) % pool.length
  return equationById.get(pool[index]) ?? fallbackEquationManifest[0]
}
