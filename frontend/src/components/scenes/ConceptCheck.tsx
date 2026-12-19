import type { ReactElement } from "react"
import { useEffect, useRef, useState } from "react"
import { ArrowRight, RotateCcw } from "lucide-react"
import { getConceptChecks, type ConceptCheck as ConceptCheckContent } from "../../data/conceptChecks"
import { track } from "../../lib/analytics"
import { recordStudyActivity } from "../../lib/streak"
import { recordReviewResult } from "../../lib/reviewQueue"

interface ConceptCheckProps {
  equationId: number
  onAnswer?: (index: number | null) => void
  onCompleted?: (correct: boolean) => void
  resetKey?: string | number
  variant?: "practice" | "lesson"
}

/** Curated concept checks, supporting multi-step practice and single-step guided lessons. */
export function ConceptCheck({ equationId, onAnswer, onCompleted, resetKey, variant = "practice" }: ConceptCheckProps): ReactElement | null {
  const checks = getConceptChecks(equationId)
  if (checks.length === 0) return null

  return (
    <ConceptCheckSequence
      key={JSON.stringify([equationId, resetKey])}
      equationId={equationId}
      checks={variant === "lesson" ? [checks[0]] : checks}
      onAnswer={onAnswer}
      onCompleted={onCompleted}
      variant={variant}
    />
  )
}

function ConceptCheckSequence({
  equationId,
  checks,
  onAnswer,
  onCompleted,
  variant,
}: {
  equationId: number
  checks: ConceptCheckContent[]
  onAnswer?: ConceptCheckProps["onAnswer"]
  onCompleted?: ConceptCheckProps["onCompleted"]
  variant: "practice" | "lesson"
}): ReactElement {
  const [questionIdx, setQuestionIdx] = useState(0)
  const check = checks[questionIdx] ?? checks[0]

  return (
    <ConceptCheckQuestion
      key={`${equationId}-${questionIdx}`}
      equationId={equationId}
      check={check}
      index={questionIdx}
      total={checks.length}
      onAnswer={onAnswer}
      onCompleted={onCompleted}
      onNext={questionIdx + 1 < checks.length ? () => setQuestionIdx((i) => i + 1) : undefined}
      onRestart={checks.length > 1 && questionIdx > 0 ? () => setQuestionIdx(0) : undefined}
      variant={variant}
    />
  )
}

function ConceptCheckQuestion({
  equationId,
  check,
  index,
  total,
  onAnswer,
  onCompleted,
  onNext,
  onRestart,
  variant,
}: {
  equationId: number
  check: ConceptCheckContent
  index: number
  total: number
  onAnswer?: ConceptCheckProps["onAnswer"]
  onCompleted?: ConceptCheckProps["onCompleted"]
  onNext?: () => void
  onRestart?: () => void
  variant: "practice" | "lesson"
}): ReactElement {
  const [selected, setSelected] = useState<number | null>(null)
  const firstOptionRef = useRef<HTMLButtonElement>(null)
  const retryRequestedRef = useRef(false)
  const answered = selected !== null
  const isRight = selected === check.correctIndex
  const revealAnswer = answered && (variant === "practice" || isRight)

  useEffect(() => {
    if (selected === null && retryRequestedRef.current) {
      retryRequestedRef.current = false
      firstOptionRef.current?.focus()
    }
  }, [selected])

  return (
    <div role="group" aria-label="Concept check" className="w-full">
      {total > 1 && variant === "practice" && (
        <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-semibold text-[var(--studio-muted)]">
          <span>Challenge {index + 1} of {total}</span>
          <div className="flex items-center gap-1" aria-hidden="true">
            {Array.from({ length: total }, (_, dotIdx) => (
              <span
                key={dotIdx}
                className={`h-1.5 w-4 rounded-full transition-colors ${
                  dotIdx === index ? "bg-ocean" : dotIdx < index ? "bg-emerald-500" : "bg-[var(--studio-line)]"
                }`}
              />
            ))}
          </div>
        </div>
      )}

      <p className="text-xs font-medium leading-relaxed text-slate-700 dark:text-slate-200">{check.question}</p>

      <div className="mt-2.5 flex flex-col gap-1.5">
        {check.options.map((opt, i) => {
          const isCorrect = i === check.correctIndex
          const isChosen = i === selected
          let tone =
            "border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
          if (revealAnswer && isCorrect)
            tone = "border-emerald-400 bg-emerald-50 text-emerald-700 dark:border-emerald-500/50 dark:bg-emerald-500/10 dark:text-emerald-300"
          else if (answered && isChosen) tone = "border-red-300 bg-red-50 text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300"
          else if (answered) tone = "border-slate-200 text-slate-400 dark:border-slate-700 dark:text-slate-500"
          return (
            <button
              key={i}
              ref={i === 0 ? firstOptionRef : undefined}
              type="button"
              disabled={variant === "lesson" && answered}
              onClick={() => {
                const correct = i === check.correctIndex
                setSelected(i)
                onAnswer?.(i)
                onCompleted?.(correct)
                recordReviewResult(equationId, correct)
                if (correct) recordStudyActivity("check")
                track("concept_check_answered", { equationId, correct })
              }}
              aria-pressed={isChosen}
              className={`min-h-11 rounded-lg border px-3 py-2 text-left text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${tone}`}
            >
              <span aria-hidden="true">{revealAnswer && isCorrect ? "✓ " : answered && isChosen ? "✗ " : ""}</span>
              {opt}
            </button>
          )
        })}
      </div>

      {answered && (
        <div className="mt-2.5">
          <p role="status" aria-live="polite" className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <span className={`font-semibold ${isRight ? "text-emerald-700 dark:text-emerald-400" : "text-slate-700 dark:text-slate-200"}`}>
              {isRight ? "Correct. " : "Not quite. "}
            </span>
            {variant === "lesson" && !isRight
              ? "Look at how the variables change the visualization, then try another answer."
              : check.explanation}
          </p>
          {variant === "lesson" && !isRight && (
            <button
              type="button"
              className="mt-1 min-h-11 rounded px-1 text-xs font-medium text-ocean focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
              onClick={() => { retryRequestedRef.current = true; setSelected(null); onAnswer?.(null) }}
            >
              Try again
            </button>
          )}
          {variant === "practice" && (onNext || onRestart) && (
            <div className="mt-2.5 flex items-center gap-2">
              {onNext && (
                <button
                  type="button"
                  onClick={onNext}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-ocean px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-ocean/90"
                >
                  Next challenge <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              {onRestart && (
                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--studio-line)] px-3 py-1.5 text-xs font-semibold text-[var(--studio-muted)] transition hover:text-[var(--studio-ink)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Back to challenge 1
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
