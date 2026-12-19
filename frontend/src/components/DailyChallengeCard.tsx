import type { ReactElement } from "react"
import { useState } from "react"
import { ArrowRight, CheckCircle2, Flame } from "lucide-react"
import { getConceptCheck } from "../data/conceptChecks"
import { getDailyChallengeEquation } from "../data/learningPaths"
import { recordStudyActivity, useStudyStreak } from "../lib/streak"
import { prefetchEquationExperience } from "../lib/prefetchEquationExperience"
import { AutoFitDeferredInlineMath } from "./math/AutoFitDeferredInlineMath"

interface DailyChallengeCardProps {
  onOpenEquation: (id: number) => void
}

export function DailyChallengeCard({ onOpenEquation }: DailyChallengeCardProps): ReactElement | null {
  const equation = getDailyChallengeEquation()
  const check = getConceptCheck(equation.id)
  const streak = useStudyStreak()
  const [selected, setSelected] = useState<number | null>(null)

  if (!check) return null

  const answered = selected !== null
  const isCorrect = selected === check.correctIndex

  function handleSelect(index: number) {
    setSelected(index)
    if (index === check!.correctIndex) {
      recordStudyActivity("daily_challenge")
    }
  }

  return (
    <section
      aria-labelledby="daily-challenge-heading"
      className="mb-12 rounded-[20px] border border-[var(--studio-line)] bg-[var(--studio-panel)] p-5 sm:mb-14 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--studio-line)] pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ocean dark:text-[#a9beff]">
            Today&apos;s challenge
          </p>
          <h2 id="daily-challenge-heading" className="mt-1 font-display text-lg font-bold tracking-tight text-ink dark:text-slate-100">
            {equation.title}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          {streak.dailyChallengeDoneToday && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#edf5f2] px-3 py-1 text-xs font-semibold text-[#167c66] dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Solved today
            </span>
          )}
          {streak.currentStreak > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              {streak.currentStreak} day streak
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        <div>
          <p className="text-base font-medium leading-relaxed text-ink dark:text-slate-100">
            {check.question}
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2" role="group" aria-label="Daily challenge options">
            {check.options.map((option, index) => {
              const chosen = selected === index
              const rightOption = index === check.correctIndex
              let tone =
                "border-[var(--studio-line)] bg-transparent text-slate-700 hover:border-ocean/60 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/70"
              if (answered && rightOption) {
                tone = "border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-500/60 dark:bg-emerald-950/40 dark:text-emerald-200"
              } else if (answered && chosen) {
                tone = "border-red-300 bg-red-50 text-red-700 dark:border-red-500/50 dark:bg-red-950/40 dark:text-red-300"
              }
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleSelect(index)}
                  aria-pressed={chosen}
                  className={`min-h-11 rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition ${tone}`}
                >
                  {option}
                </button>
              )
            })}
          </div>
          {answered && (
            <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
              <p className={`font-semibold ${isCorrect ? "text-[#167c66] dark:text-emerald-300" : "text-slate-800 dark:text-slate-100"}`}>
                {isCorrect ? "Spot on — +35 XP." : "Not quite — try testing it live."}
              </p>
              <p className="mt-1">{check.explanation}</p>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[var(--studio-line)] bg-[var(--studio-canvas)] p-5">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {equation.author}{equation.year ? `, ${equation.year}` : ""}
            </p>
            <div aria-hidden="true" className="my-4 overflow-hidden py-1 text-lg text-ink dark:text-slate-100">
              <AutoFitDeferredInlineMath math={equation.formula} minScale={0.65} overflow="hidden" />
            </div>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              See why this works by dragging the variables yourself in the interactive lab.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenEquation(equation.id)}
            onMouseEnter={() => void prefetchEquationExperience(equation.id)}
            onFocus={() => void prefetchEquationExperience(equation.id)}
            className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-ocean px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#264bc0]"
          >
            Test it in the lab
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  )
}
