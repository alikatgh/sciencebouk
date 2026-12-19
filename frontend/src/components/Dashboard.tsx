import type { ReactElement } from "react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowRight, Brain, Clock, Flame, Loader2, Settings, Trophy, Sparkles, Target, BookOpen, Route, Zap } from "lucide-react"
import { useAuth } from "../auth/AuthContext"
import { useAllProgress } from "../progress/useProgress"
import { resolveEquationManifest, useEquationManifest } from "../data/equationManifest"
import { getLearningPathsWithProgress } from "../data/learningPaths"
import { useStudyStreak } from "../lib/streak"
import { useReviewQueue } from "../lib/reviewQueue"
import { ConceptCheck } from "./scenes/ConceptCheck"
import { api } from "../api/client"
import type { DashboardData } from "../api/client"
import { BILLING_ENABLED } from "../config/billing"
import { interpolateContent, useDashboardPageContent } from "../data/pageContent"
import { prefetchEquationExperience } from "../lib/prefetchEquationExperience"
import { safeRedirect } from "../lib/safeRedirect"
import { Button } from "./ui/button"
import { Progress } from "./ui/progress"
import { PageFrame } from "./PageFrame"

export default function Dashboard(): ReactElement {
  const dashboardPageContent = useDashboardPageContent()
  const { isPro, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const manifestQuery = useEquationManifest()
  const equationManifest = resolveEquationManifest(manifestQuery.data)
  const { completedCount, totalTimeMinutes, total, progressByEquation } = useAllProgress()
  const studyStreak = useStudyStreak()
  const { dueCards, masteredCount } = useReviewQueue()
  const [activeReviewEqId, setActiveReviewEqId] = useState<number | null>(null)
  const [serverData, setServerData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [analyticsError, setAnalyticsError] = useState(false)
  const [portalLoading, setPortalLoading] = useState(false)

  useEffect(() => {
    if (!isPro || !isAuthenticated) { setLoading(false); return }
    setAnalyticsError(false)
    api.analytics.dashboard()
      .then((data) => { setServerData(data); setAnalyticsError(false) })
      .catch(() => { setAnalyticsError(true) })
      .finally(() => setLoading(false))
  }, [isPro, isAuthenticated])

  const handleManageSubscription = useCallback(async () => {
    if (!BILLING_ENABLED) return
    setPortalLoading(true)
    try { const { url } = await api.payments.portal(); safeRedirect(url) } catch { setPortalLoading(false) }
  }, [])

  const { completed, inProgress, notStarted, explored, continueEq } = useMemo(() => {
    const completedItems: Array<{
      id: number
      title: string
      formula: string
      author: string
      year: string
      category: string
      completed: boolean
      timeSpent: number
      varsExplored: number
    }> = []
    const inProgressItems: typeof completedItems = []
    const notStartedItems: typeof completedItems = []
    let exploredCount = 0

    for (const equation of equationManifest) {
      const progress = progressByEquation.get(equation.id)
      const item = {
        ...equation,
        completed: progress?.completed ?? false,
        timeSpent: progress?.timeSpentSeconds ?? 0,
        varsExplored: progress?.variablesExplored?.length ?? 0,
      }

      if (item.timeSpent > 0) exploredCount += 1

      if (item.completed) {
        completedItems.push(item)
        continue
      }

      if (item.timeSpent > 0) {
        inProgressItems.push(item)
        continue
      }

      notStartedItems.push(item)
    }

    inProgressItems.sort((a, b) => b.timeSpent - a.timeSpent)

    return {
      completed: completedItems,
      inProgress: inProgressItems,
      notStarted: notStartedItems,
      explored: exploredCount,
      continueEq: inProgressItems[0] ?? notStartedItems[0] ?? null,
    }
  }, [equationManifest, progressByEquation])
  const completedIds = useMemo(
    () => new Set(completed.map((eq) => eq.id)),
    [completed],
  )
  const pathProgress = useMemo(
    () => getLearningPathsWithProgress(completedIds),
    [completedIds],
  )
  const equationById = useMemo(
    () => new Map(equationManifest.map((eq) => [eq.id, eq])),
    [equationManifest],
  )
  const currentReviewId = activeReviewEqId ?? dueCards[0]?.equationId ?? null
  const currentReviewEq = currentReviewId ? equationById.get(currentReviewId) ?? null : null
  const streak = Math.max(studyStreak.currentStreak, serverData?.currentStreak ?? 0)
  const mobileStatCards = [
    {
      key: "completed",
      value: `${completedCount}`,
      suffix: `/${total}`,
      label: dashboardPageContent.stats.completed,
      icon: <Target className="h-5 w-5 text-emerald-500" />,
      iconBg: "bg-emerald-50 dark:bg-emerald-950/40",
    },
    {
      key: "explored",
      value: `${explored}`,
      label: dashboardPageContent.stats.explored,
      icon: <BookOpen className="h-5 w-5 text-blue-500" />,
      iconBg: "bg-blue-50 dark:bg-blue-950/40",
    },
    {
      key: "streak",
      value: `${streak}`,
      suffix: streak === 1 ? " day" : " days",
      label: dashboardPageContent.stats.streak,
      icon: <Flame className="h-5 w-5 text-amber-500" />,
      iconBg: "bg-amber-50 dark:bg-amber-950/40",
    },
    {
      key: "time",
      value: `${totalTimeMinutes}m`,
      label: dashboardPageContent.stats.studyTime,
      icon: <Clock className="h-5 w-5 text-purple-500" />,
      iconBg: "bg-purple-50 dark:bg-purple-950/40",
    },
  ]

  return (
    <PageFrame title={dashboardPageContent.title} description="Track your daily streak, follow guided learning paths, and pick up your next experiment.">

      {loading ? (
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-ocean" />
        </div>
      ) : (
        <div>

            {/* Analytics error notice */}
            {analyticsError && (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-700 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-400">
                {dashboardPageContent.analyticsError}
              </div>
            )}

            {/* Hero row: continue learning + stats */}
            <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
              {/* Left: continue learning — the main CTA */}
              {continueEq ? (
                <button
                  onClick={() => navigate(`/equation/${continueEq.id}`)}
                  onMouseEnter={() => {
                    void prefetchEquationExperience(continueEq.id)
                  }}
                  onFocus={() => {
                    void prefetchEquationExperience(continueEq.id)
                  }}
                  className="studio-surface flex flex-col items-start justify-between gap-6 rounded-2xl border p-6 text-left transition-colors hover:border-ocean sm:p-8"
                  type="button"
                >
                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-ocean text-white  sm:h-14 sm:w-14">
                    <ArrowRight className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ocean">
                      {inProgress.length > 0 ? dashboardPageContent.cta.continueStarted : dashboardPageContent.cta.startJourney}
                    </p>
                    <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">{continueEq.title}</p>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {continueEq.timeSpent > 0
                        ? `${Math.round(continueEq.timeSpent / 60)}m studied · ${continueEq.varsExplored} variables explored`
                        : `${continueEq.category} · ${continueEq.author}`
                      }
                    </p>
                  </div>
                </button>
              ) : (
                <div className="flex items-center justify-center rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-5 dark:border-emerald-700 dark:bg-emerald-950/30">
                  <div className="text-center">
                    <Trophy className="mx-auto h-8 w-8 text-emerald-500" />
                    <p className="mt-2 text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      {interpolateContent(dashboardPageContent.cta.allDoneTemplate, { total })}
                    </p>
                  </div>
                </div>
              )}

              {/* Right: stats grid */}
              <div className="grid grid-cols-2 gap-3">
                {mobileStatCards.map((card) => (
                  <div
                    key={card.key}
                    className="studio-surface flex min-w-0 flex-col items-start gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:p-5"
                  >
                    <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${card.iconBg}`}>
                      {card.icon}
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-slate-900 dark:text-white">
                        {card.value}
                        {card.suffix && <span className="text-sm font-normal text-slate-400">{card.suffix}</span>}
                      </p>
                      <p className="text-xs text-slate-500">{card.label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 7-day consistency & XP bar */}
            <div className="studio-surface mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300">
                  <Zap className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {studyStreak.totalXp} XP · {studyStreak.activeToday ? "Active today" : streak > 0 ? "Keep your streak alive today" : "Complete a step to start a streak"}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Longest streak: {studyStreak.longestStreak} {studyStreak.longestStreak === 1 ? "day" : "days"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2" aria-label="Last 7 days activity">
                {studyStreak.last7Days.map((day) => (
                  <div key={day.date} className="flex flex-col items-center gap-1">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${
                        day.active
                          ? "bg-[#167c66] text-white dark:bg-emerald-500 dark:text-slate-950"
                          : day.isToday
                            ? "border-2 border-dashed border-ocean text-ocean dark:border-blue-300 dark:text-blue-300"
                            : "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500"
                      }`}
                      title={`${day.date}: ${day.active ? "Active" : "No activity"}`}
                    >
                      {day.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Spaced-Repetition Review Queue */}
            <div className="studio-surface mt-6 rounded-2xl border p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--studio-tint)] text-[var(--studio-accent)]">
                    <Brain className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-[var(--studio-ink)]">
                      Spaced-repetition review
                    </h3>
                    <p className="text-xs text-[var(--studio-muted)]">
                      {dueCards.length > 0
                        ? `${dueCards.length} ${dueCards.length === 1 ? "concept" : "concepts"} due for active recall · ${masteredCount} mastered`
                        : masteredCount > 0
                          ? `All caught up · ${masteredCount} ${masteredCount === 1 ? "concept" : "concepts"} in long-term memory`
                          : "Answer concept checks or prediction challenges to build your personal review queue."}
                    </p>
                  </div>
                </div>
                {dueCards.length > 0 && currentReviewEq && (
                  <button
                    type="button"
                    onClick={() => navigate(`/equation/${currentReviewEq.id}`)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--studio-line)] px-3 py-1.5 text-xs font-semibold text-[var(--studio-accent)] transition hover:border-ocean"
                  >
                    Open lab <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {dueCards.length > 0 && currentReviewEq && (
                <div className="mt-4 rounded-xl border border-[var(--studio-line)] bg-[var(--studio-surface-subtle)] p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--studio-ink)]">
                      #{currentReviewEq.id} · {currentReviewEq.title}
                    </span>
                    {dueCards.length > 1 && (
                      <div className="flex flex-wrap gap-1">
                        {dueCards.slice(0, 5).map((card) => (
                          <button
                            key={card.equationId}
                            type="button"
                            onClick={() => setActiveReviewEqId(card.equationId)}
                            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                              card.equationId === currentReviewEq.id
                                ? "bg-ocean text-white"
                                : "border border-[var(--studio-line)] bg-[var(--studio-control)] text-[var(--studio-muted)] hover:text-[var(--studio-ink)]"
                            }`}
                          >
                            #{card.equationId}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <ConceptCheck
                    equationId={currentReviewEq.id}
                    resetKey={`dash-review-${currentReviewEq.id}`}
                    variant="practice"
                    onCompleted={() => {
                      const nextCard = dueCards.find((c) => c.equationId !== currentReviewEq.id)
                      if (nextCard) {
                        setTimeout(() => setActiveReviewEqId(nextCard.equationId), 1400)
                      }
                    }}
                  />
                </div>
              )}
            </div>

            {/* Curated Learning Paths mastery */}
            <div className="mt-9">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-800 dark:text-slate-200">
                  <Route className="h-4 w-4 text-ocean" aria-hidden="true" /> Learning paths
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">Guided tracks built on prerequisites</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {pathProgress.map((path) => (
                  <div
                    key={path.slug}
                    className="studio-surface flex flex-col rounded-2xl border p-5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium">{path.level}</span>
                      <span className="tabular-nums">{path.completedCount}/{path.totalCount} mastered</span>
                    </div>
                    <h4 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-white">{path.title}</h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{path.subtitle}</p>
                    <div className="mt-4">
                      <Progress value={path.percent} className="h-1.5" aria-label={`${path.title}: ${path.percent}% complete`} />
                    </div>
                    {path.nextEquation && (
                      <button
                        type="button"
                        onClick={() => navigate(`/equation/${path.nextEquation!.id}`)}
                        onMouseEnter={() => void prefetchEquationExperience(path.nextEquation!.id)}
                        onFocus={() => void prefetchEquationExperience(path.nextEquation!.id)}
                        className="mt-4 flex min-h-10 items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-left text-xs font-semibold text-ocean transition hover:border-ocean hover:bg-ocean/5 dark:border-slate-700 dark:text-blue-300 dark:hover:border-blue-400"
                      >
                        <span className="truncate">
                          {path.completedCount === 0 ? "Start: " : path.completedCount >= path.totalCount ? "Review: " : "Next: "}
                          {path.nextEquation.title}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* In Progress — most important section after CTA */}
            {inProgress.length > 0 && (
              <div className="mt-9">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-800 dark:text-slate-200">
                    <Sparkles className="h-3.5 w-3.5 text-ocean" /> {dashboardPageContent.sections.keepGoing}
                  </h3>
                  <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-medium text-slate-400 shadow-sm dark:bg-slate-800">
                    {interpolateContent(dashboardPageContent.sections.keepGoingCountTemplate, { count: inProgress.length })}
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {inProgress.map((eq) => {
                    const mins = Math.round(eq.timeSpent / 60)
                    return (
                      <button
                        key={eq.id}
                        onClick={() => navigate(`/equation/${eq.id}`)}
                        onMouseEnter={() => {
                          void prefetchEquationExperience(eq.id)
                        }}
                        onFocus={() => {
                          void prefetchEquationExperience(eq.id)
                        }}
                        className="flex min-w-0 items-center gap-3 rounded-xl border border-ocean/20 bg-ocean/[0.03] p-3.5 text-left transition hover:bg-ocean/[0.06] hover:shadow-sm sm:min-w-0 sm:rounded-xl sm:p-4"
                        type="button"
                      >
                        <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-ocean/10 text-xs font-bold text-ocean">
                          {eq.id}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-800 dark:text-white">{eq.title}</p>
                          <p className="text-xs text-slate-500">{mins}m · {eq.varsExplored} vars explored</p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Not Started — discovery section */}
            {notStarted.length > 0 && (
              <div className="mt-9">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-bold text-slate-800 dark:text-slate-200">
                    {dashboardPageContent.sections.discover}
                  </h3>
                  <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-medium text-slate-400 shadow-sm dark:bg-slate-800">
                    {interpolateContent(dashboardPageContent.sections.discoverCountTemplate, { count: notStarted.length })}
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {notStarted.map((eq) => (
                    <button
                      key={eq.id}
                      onClick={() => navigate(`/equation/${eq.id}`)}
                      onMouseEnter={() => {
                        void prefetchEquationExperience(eq.id)
                      }}
                      onFocus={() => {
                        void prefetchEquationExperience(eq.id)
                      }}
                      className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-slate-300 hover:shadow-sm dark:border-slate-700 dark:bg-slate-800 sm:min-w-0 sm:rounded-xl sm:p-4 sm:shadow-none"
                      type="button"
                    >
                      <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-400 dark:bg-slate-700">
                        {eq.id}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{eq.title}</p>
                        <p className="text-xs text-slate-500">{eq.category}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Completed — celebration section */}
            {completed.length > 0 && (
              <div className="mt-9">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-bold text-emerald-700 dark:text-emerald-400">
                    ✓ {dashboardPageContent.sections.completed}
                  </h3>
                  <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-medium text-slate-400 shadow-sm dark:bg-slate-800">
                    {interpolateContent(dashboardPageContent.sections.completedCountTemplate, { count: completed.length })}
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {completed.map((eq) => (
                    <button
                      key={eq.id}
                      onClick={() => navigate(`/equation/${eq.id}`)}
                      onMouseEnter={() => {
                        void prefetchEquationExperience(eq.id)
                      }}
                      onFocus={() => {
                        void prefetchEquationExperience(eq.id)
                      }}
                      className="flex min-w-0 items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 text-left shadow-sm transition hover:bg-emerald-50 dark:border-emerald-800/50 dark:bg-emerald-950/20 sm:min-w-0 sm:rounded-xl sm:p-4 sm:shadow-none"
                      type="button"
                    >
                      <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-xs font-bold text-white">
                        ✓
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">{eq.title}</p>
                        <p className="text-[10px] text-emerald-500/60">{Math.round(eq.timeSpent / 60)}m total</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {BILLING_ENABLED && (
              <div className="mt-9 flex justify-end border-t border-slate-200 pt-6 dark:border-slate-800">
                <Button variant="outline" onClick={handleManageSubscription} disabled={portalLoading}>
                  <Settings className="h-4 w-4" />
                  {portalLoading ? "Loading..." : "Manage subscription"}
                </Button>
              </div>
            )}
        </div>
      )}
    </PageFrame>
  )
}
