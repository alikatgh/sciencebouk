import { useEffect, useState } from "react"

export const REVIEW_QUEUE_STORAGE_KEY = "sciencebouk_review_queue_v1"
const REVIEW_EVENT = "sciencebouk-review-queue-changed"
const INTERVAL_DAYS = [1, 3, 7, 14, 30] as const

export interface ReviewCard {
  equationId: number
  /** Consecutive correct recalls; resets to 0 on a miss. */
  streak: number
  /** ISO date string YYYY-MM-DD when this equation is next due for review. */
  nextReviewDate: string
  /** ISO date string YYYY-MM-DD of the most recent attempt. */
  lastReviewedDate: string
  attempts: number
  correctCount: number
}

function toIsoDay(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function addDays(date: Date, days: number): string {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
  return toIsoDay(copy)
}

export function readReviewQueue(): Record<number, ReviewCard> {
  if (typeof localStorage === "undefined") return {}
  try {
    const raw = localStorage.getItem(REVIEW_QUEUE_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, ReviewCard>
    const out: Record<number, ReviewCard> = {}
    for (const [k, v] of Object.entries(parsed)) {
      const id = Number(k)
      if (!Number.isInteger(id) || id < 1 || !v || typeof v.nextReviewDate !== "string") continue
      out[id] = {
        equationId: id,
        streak: typeof v.streak === "number" ? Math.max(0, v.streak) : 0,
        nextReviewDate: v.nextReviewDate,
        lastReviewedDate: typeof v.lastReviewedDate === "string" ? v.lastReviewedDate : v.nextReviewDate,
        attempts: typeof v.attempts === "number" ? Math.max(0, v.attempts) : 0,
        correctCount: typeof v.correctCount === "number" ? Math.max(0, v.correctCount) : 0,
      }
    }
    return out
  } catch {
    return {}
  }
}

function writeReviewQueue(queue: Record<number, ReviewCard>): void {
  if (typeof localStorage === "undefined") return
  try {
    localStorage.setItem(REVIEW_QUEUE_STORAGE_KEY, JSON.stringify(queue))
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(REVIEW_EVENT))
    }
  } catch {
    // Ignore private-mode storage failures.
  }
}

/**
 * Record an active recall outcome (concept check or prediction challenge).
 * Wrong answers schedule immediate review (today); correct recalls expand
 * the spacing interval (1 -> 3 -> 7 -> 14 -> 30 days).
 */
export function recordReviewResult(equationId: number, correct: boolean, now = new Date()): ReviewCard {
  const queue = readReviewQueue()
  const existing = queue[equationId]
  const today = toIsoDay(now)
  const nextStreak = correct ? (existing?.streak ?? 0) + 1 : 0
  const daysUntilNext = correct
    ? INTERVAL_DAYS[Math.min(nextStreak - 1, INTERVAL_DAYS.length - 1)]
    : 0

  const card: ReviewCard = {
    equationId,
    streak: nextStreak,
    nextReviewDate: addDays(now, daysUntilNext),
    lastReviewedDate: today,
    attempts: (existing?.attempts ?? 0) + 1,
    correctCount: (existing?.correctCount ?? 0) + (correct ? 1 : 0),
  }
  queue[equationId] = card
  writeReviewQueue(queue)
  return card
}

/** Return cards due on or before today, prioritizing missed cards first. */
export function getDueReviewCards(queue: Record<number, ReviewCard>, now = new Date()): ReviewCard[] {
  const today = toIsoDay(now)
  return Object.values(queue)
    .filter((card) => card.nextReviewDate <= today)
    .sort((a, b) => {
      if (a.streak !== b.streak) return a.streak - b.streak
      return a.nextReviewDate.localeCompare(b.nextReviewDate)
    })
}

export function useReviewQueue(now?: Date): {
  cards: Record<number, ReviewCard>
  dueCards: ReviewCard[]
  masteredCount: number
} {
  const [cards, setCards] = useState<Record<number, ReviewCard>>(() => readReviewQueue())

  useEffect(() => {
    const sync = () => setCards(readReviewQueue())
    window.addEventListener(REVIEW_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(REVIEW_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [])

  const dueCards = getDueReviewCards(cards, now)
  const masteredCount = Object.values(cards).filter((c) => c.streak >= 2).length
  return { cards, dueCards, masteredCount }
}
