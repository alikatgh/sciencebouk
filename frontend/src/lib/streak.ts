import { useSyncExternalStore } from "react"

export type StudyActivityKind = "step" | "check" | "lesson" | "daily_challenge"

export interface StreakDay {
  date: string
  label: string
  active: boolean
  isToday: boolean
}

export interface StreakSnapshot {
  currentStreak: number
  longestStreak: number
  activeToday: boolean
  totalXp: number
  activeDaysCount: number
  dailyChallengeDoneToday: boolean
  last7Days: StreakDay[]
}

interface StoredActivity {
  dates: string[]
  dailyChallengeDates: string[]
  xp: number
}

const STORAGE_KEY = "sciencebouk-activity-v1"
const XP_REWARDS: Record<StudyActivityKind, number> = {
  step: 10,
  check: 15,
  lesson: 50,
  daily_challenge: 35,
}
const DAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"]

const listeners = new Set<() => void>()
let storageListenerAttached = false
let version = 0
let cachedSnapshot: { version: number; todayKey: string; snapshot: StreakSnapshot } | null = null

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function addDays(date: Date, delta: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  next.setDate(next.getDate() + delta)
  return next
}

function parseDateKey(key: string): Date | null {
  const match = key.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return null
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

function emptyActivity(): StoredActivity {
  return { dates: [], dailyChallengeDates: [], xp: 0 }
}

function readStoredActivity(): StoredActivity {
  if (typeof localStorage === "undefined") return emptyActivity()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyActivity()
    const parsed = JSON.parse(raw) as Partial<StoredActivity>
    const dates = Array.isArray(parsed.dates)
      ? [...new Set(parsed.dates.filter((d): d is string => typeof d === "string" && parseDateKey(d) !== null))].sort()
      : []
    const dailyChallengeDates = Array.isArray(parsed.dailyChallengeDates)
      ? [...new Set(parsed.dailyChallengeDates.filter((d): d is string => typeof d === "string" && parseDateKey(d) !== null))].sort()
      : []
    const xp = typeof parsed.xp === "number" && Number.isFinite(parsed.xp) && parsed.xp >= 0 ? Math.round(parsed.xp) : 0
    return { dates, dailyChallengeDates, xp }
  } catch {
    return emptyActivity()
  }
}

function writeStoredActivity(activity: StoredActivity): void {
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(activity))
    } catch {
      // Keep UI functional when storage is unavailable.
    }
  }
  version += 1
  cachedSnapshot = null
  for (const listener of listeners) listener()
}

function computeLongestStreak(sortedDates: string[]): number {
  let longest = 0
  let run = 0
  let previous: Date | null = null
  for (const key of sortedDates) {
    const current = parseDateKey(key)
    if (!current) continue
    if (previous && toLocalDateKey(addDays(previous, 1)) === key) {
      run += 1
    } else {
      run = 1
    }
    if (run > longest) longest = run
    previous = current
  }
  return longest
}

export function getStreakSnapshot(now = new Date()): StreakSnapshot {
  const todayKey = toLocalDateKey(now)
  if (cachedSnapshot && cachedSnapshot.version === version && cachedSnapshot.todayKey === todayKey) {
    return cachedSnapshot.snapshot
  }

  const activity = readStoredActivity()
  const dateSet = new Set(activity.dates)
  const activeToday = dateSet.has(todayKey)
  const yesterdayKey = toLocalDateKey(addDays(now, -1))

  // Keep streak alive through the day if the learner was active yesterday.
  let currentStreak = 0
  let cursor = activeToday ? new Date(now.getFullYear(), now.getMonth(), now.getDate()) : addDays(now, -1)
  if (activeToday || dateSet.has(yesterdayKey)) {
    while (dateSet.has(toLocalDateKey(cursor))) {
      currentStreak += 1
      cursor = addDays(cursor, -1)
    }
  }

  const last7Days: StreakDay[] = []
  for (let offset = -6; offset <= 0; offset += 1) {
    const day = addDays(now, offset)
    const key = toLocalDateKey(day)
    last7Days.push({
      date: key,
      label: DAY_LABELS[day.getDay()],
      active: dateSet.has(key),
      isToday: offset === 0,
    })
  }

  const snapshot: StreakSnapshot = {
    currentStreak,
    longestStreak: computeLongestStreak(activity.dates),
    activeToday,
    totalXp: activity.xp,
    activeDaysCount: activity.dates.length,
    dailyChallengeDoneToday: activity.dailyChallengeDates.includes(todayKey),
    last7Days,
  }
  cachedSnapshot = { version, todayKey, snapshot }
  return snapshot
}

export function recordStudyActivity(kind: StudyActivityKind, now = new Date()): StreakSnapshot {
  const todayKey = toLocalDateKey(now)
  const activity = readStoredActivity()
  const dates = activity.dates.includes(todayKey) ? activity.dates : [...activity.dates, todayKey].sort()
  let dailyChallengeDates = activity.dailyChallengeDates
  let xp = activity.xp

  if (kind === "daily_challenge") {
    if (!dailyChallengeDates.includes(todayKey)) {
      dailyChallengeDates = [...dailyChallengeDates, todayKey].sort()
      xp += XP_REWARDS.daily_challenge
    }
  } else {
    xp += XP_REWARDS[kind]
  }

  writeStoredActivity({ dates, dailyChallengeDates, xp })
  return getStreakSnapshot(now)
}

export function resetStudyStreakForTests(): void {
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
  }
  version += 1
  cachedSnapshot = null
  for (const listener of listeners) listener()
}

function handleStorage(event: StorageEvent): void {
  if (event.key !== null && event.key !== STORAGE_KEY) return
  version += 1
  cachedSnapshot = null
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  if (typeof window !== "undefined" && !storageListenerAttached) {
    window.addEventListener("storage", handleStorage)
    storageListenerAttached = true
  }
  return () => {
    listeners.delete(listener)
    if (typeof window !== "undefined" && storageListenerAttached && listeners.size === 0) {
      window.removeEventListener("storage", handleStorage)
      storageListenerAttached = false
    }
  }
}

const getLiveSnapshot = () => getStreakSnapshot()

export function useStudyStreak(): StreakSnapshot {
  return useSyncExternalStore(subscribe, getLiveSnapshot, getLiveSnapshot)
}
