import type { ReactElement } from "react"
import { useMemo, useState, useCallback } from "react"
import {
  buildAreaPath,
  buildLinePath,
  getTicks,
  useChartFrame,
} from "../charts/simpleChart"
import { TeachableEquation } from "../teaching/TeachableEquation"
import { useLessonCopy } from "../teaching/lessonContent"
import type { Variable, LessonStep } from "../teaching/types"
import { VAR_COLORS } from "../teaching/types"
import { interpolateSceneCopy, useSceneCopy } from "../../data/sceneCopy"
import { SCENE_STAGE_CLASS } from "./sceneTheme"


function shannonEntropy(p: number): number {
  if (p <= 0 || p >= 1) return 0
  return -p * Math.log2(p) - (1 - p) * Math.log2(1 - p)
}

const variables: Variable[] = [
  { name: 'p', symbol: 'p', latex: 'p', value: 0.5, min: 0.01, max: 0.99, step: 0.01, color: VAR_COLORS.primary, description: 'Probability of outcome A' },
]

function buildLessons(lessonCopy: Record<string, Pick<LessonStep, "instruction" | "hint" | "insight">>): LessonStep[] {
  return [
  { id: 'max-entropy', instruction: lessonCopy["max-entropy"].instruction, hint: lessonCopy["max-entropy"].hint, highlightElements: ['p'], unlockedVariables: ['p'], successCondition: { type: 'value_reached', target: 'p', value: 0.5, tolerance: 0.05 }, celebration: 'subtle', insight: lessonCopy["max-entropy"].insight },
  { id: 'low-entropy', instruction: lessonCopy["low-entropy"].instruction, hint: lessonCopy["low-entropy"].hint, highlightElements: ['p'], unlockedVariables: ['p'], successCondition: { type: 'value_reached', target: 'p', value: 0.99, tolerance: 0.03 }, celebration: 'subtle', insight: lessonCopy["low-entropy"].insight },
  { id: 'explore-curve', instruction: lessonCopy["explore-curve"].instruction, hint: lessonCopy["explore-curve"].hint, highlightElements: ['p'], unlockedVariables: ['p'], successCondition: { type: 'variable_changed', target: 'p' }, celebration: 'big', insight: lessonCopy["explore-curve"].insight },
  ]
}

export function InformationScene(): ReactElement {
  const lessonCopy = useLessonCopy("information")
  const sceneCopy = useSceneCopy("information")
  const lessons = buildLessons(lessonCopy)
  return (
    <TeachableEquation
      hook="You're playing 20 Questions. If the answer is almost certainly 'yes', the question was useless. The most useful question is the one you're most uncertain about."
      hookAction="Drag the probability to see how uncertainty changes."
      formula="{H} = -{p}\u00D7log({p}) - (1-{p})\u00D7log(1-{p})"
      variables={variables}
      lessonSteps={lessons}
      buildLiveFormula={(v) => {
        const H = shannonEntropy(v.p)
        return `H = -{\\color{#3b82f6}${v.p.toFixed(2)}}\\log({\\color{#3b82f6}${v.p.toFixed(2)}}) - ${(1 - v.p).toFixed(2)}\\log(${(1 - v.p).toFixed(2)}) = {\\color{#ef4444}${H.toFixed(3)}}`
      }}
      buildResultLine={(v) => interpolateSceneCopy(sceneCopy.resultLine.entropy, {
        entropy: shannonEntropy(v.p).toFixed(4),
      })}
      describeResult={(v) => {
        const H = shannonEntropy(v.p)
        if (H > 0.95) return sceneCopy.description.maximumUncertainty
        if (H < 0.2) return sceneCopy.description.almostCertain
        return interpolateSceneCopy(sceneCopy.description.default, { entropy: H.toFixed(2) })
      }}
      presets={[
        { label: "Fair coin (p=0.5)", values: { p: 0.5 } },
        { label: "Biased (p=0.9)", values: { p: 0.9 } },
        { label: "Certain (p=0.99)", values: { p: 0.99 } },
      ]}
    >
      {({ vars, setVar }) => (
        <InformationChart prob={vars.p} onVarChange={setVar} />
      )}
    </TeachableEquation>
  )
}

interface InformationChartProps {
  prob: number
  onVarChange?: (name: string, value: number) => void
}

function InformationChart({ prob, onVarChange }: InformationChartProps): ReactElement {
  const sceneCopy = useSceneCopy("information")
  const entropy = shannonEntropy(prob)
  const q = 1 - prob
  const frame = useChartFrame({
    margin: { top: 20, right: 30, bottom: 36, left: 50 },
    minHeight: 300,
    xDomain: [0, 1],
    yDomain: [0, 1.1],
  })

  const [flips, setFlips] = useState<boolean[]>([])
  const [lastOutcome, setLastOutcome] = useState<string | null>(null)
  const [editingVar, setEditingVar] = useState<string | null>(null)
  const [editValue, setEditValue] = useState("")

  const handleFlip = useCallback(() => {
    const r = Math.random() < prob
    setFlips(prev => [...prev.slice(-49), r])
    setLastOutcome(r ? "H" : "T")
  }, [prob])

  const handleReset = useCallback(() => {
    setFlips([])
    setLastOutcome(null)
  }, [])

  const handleBadgeClick = useCallback((varName: string, currentValue: number) => {
    setEditingVar(varName)
    setEditValue(String(currentValue))
  }, [])

  const handleEditSubmit = useCallback(() => {
    if (editingVar && onVarChange) {
      const val = Number(editValue)
      if (!isNaN(val)) {
        if (editingVar === "p") onVarChange("p", Math.max(0.01, Math.min(0.99, Math.round(val * 100) / 100)))
      }
    }
    setEditingVar(null)
  }, [editingVar, editValue, onVarChange])

  const handleChartClick = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    if (onVarChange) {
      const x = frame.clientXToX(event.clientX)
      if (x == null) return
      onVarChange("p", Math.max(0.01, Math.min(0.99, Math.round(x * 100) / 100)))
    }
  }, [frame, onVarChange])

  const data = useMemo(() => {
    const pts: Array<{ x: number; y: number; fill?: number }> = []
    for (let x = 0.01; x <= 0.99; x += 0.005) {
      const y = shannonEntropy(x)
      pts.push({
        x: Math.round(x * 1000) / 1000,
        y,
        fill: x <= prob ? y : 0,
      })
    }
    return pts
  }, [prob])

  const heads = flips.filter(f => f).length
  const tails = flips.length - heads
  const surpriseH = prob > 0 ? -Math.log2(prob) : Infinity
  const surpriseT = q > 0 ? -Math.log2(q) : Infinity
  const compact = frame.width < 420
  const ultraCompact = frame.width < 380
  const xTicks = useMemo(() => getTicks([0, 1], ultraCompact ? 3 : compact ? 4 : 5), [compact, ultraCompact])
  const yTicks = useMemo(() => getTicks([0, 1.1], ultraCompact ? 3 : compact ? 4 : 5), [compact, ultraCompact])
  const fillPath = useMemo(() => buildAreaPath({
    data,
    xScale: frame.xScale,
    yScale: frame.yScale,
    x: (point) => point.x,
    y0: () => 0,
    y1: (point) => point.fill ?? 0,
  }), [data, frame.xScale, frame.yScale])
  const linePath = useMemo(() => buildLinePath({
    data,
    xScale: frame.xScale,
    yScale: frame.yScale,
    x: (point) => point.x,
    y: (point) => point.y,
  }), [data, frame.xScale, frame.yScale])

  return (
    <div className={SCENE_STAGE_CLASS}>
      <div className="flex h-full flex-col">
        {/* Info bar -- clickable badges */}
        <div className="flex flex-wrap items-center gap-2 px-4 pt-3">
          {editingVar === "p" ? (
            <input type="number" autoFocus value={editValue} onChange={(e) => setEditValue(e.target.value)}
              onBlur={handleEditSubmit} onKeyDown={(e) => { if (e.key === "Enter") handleEditSubmit(); if (e.key === "Escape") setEditingVar(null) }}
              className={`w-20 rounded-lg border-2 px-2 py-1 font-bold outline-none ${ultraCompact ? "text-[11px]" : compact ? "text-xs" : "text-sm"}`} style={{ borderColor: VAR_COLORS.primary, color: VAR_COLORS.primary }} />
          ) : (
            <button data-drag-variable="p" aria-label="Probability of heads" onClick={() => handleBadgeClick("p", prob)} className={`cursor-text rounded-lg border font-bold transition hover:bg-slate-50 dark:hover:bg-slate-800 ${ultraCompact ? "px-2 py-1 text-[11px]" : compact ? "px-2.5 py-1 text-xs" : "px-3 py-1 text-sm"}`} style={{ borderColor: VAR_COLORS.primary, color: VAR_COLORS.primary }} type="button" title="Click to type a value">
              p = {prob.toFixed(2)}
            </button>
          )}
          <span data-drag-variable="p" aria-label="Entropy controlled by probability of heads" className={`ml-auto rounded-lg border border-slate-200 font-extrabold dark:border-slate-600 ${ultraCompact ? "px-2 py-1 text-[11px]" : compact ? "px-2.5 py-1 text-xs" : "px-3 py-1 text-sm"}`} style={{ color: VAR_COLORS.result }}>
            {ultraCompact
              ? interpolateSceneCopy(sceneCopy.ui.entropyBadge.ultraCompact, { entropy: entropy.toFixed(3) })
              : interpolateSceneCopy(sceneCopy.ui.entropyBadge.full, { entropy: entropy.toFixed(4) })}
          </span>
        </div>

        {/* Chart area */}
        <div
          ref={frame.containerRef}
          className="min-h-0 flex-1"
          style={{ minHeight: 300, cursor: "crosshair" }}
          onClick={handleChartClick}
        >
          <svg width={frame.width} height={frame.height} viewBox={`0 0 ${frame.width} ${frame.height}`}>
            {xTicks.map((tick) => (
              <line
                key={`grid-x-${tick}`}
                x1={frame.xScale(tick)}
                x2={frame.xScale(tick)}
                y1={frame.plotTop}
                y2={frame.plotBottom}
                stroke="var(--scene-grid)"
                strokeDasharray="3 3"
              />
            ))}
            {yTicks.map((tick) => (
              <line
                key={`grid-y-${tick}`}
                x1={frame.plotLeft}
                x2={frame.plotRight}
                y1={frame.yScale(tick)}
                y2={frame.yScale(tick)}
                stroke="var(--scene-grid)"
                strokeDasharray="3 3"
              />
            ))}

            <line x1={frame.plotLeft} x2={frame.plotRight} y1={frame.plotBottom} y2={frame.plotBottom} stroke="var(--scene-hair)" />
            <line x1={frame.plotLeft} x2={frame.plotLeft} y1={frame.plotTop} y2={frame.plotBottom} stroke="var(--scene-hair)" />

            {fillPath && <path data-drag-variable="p" aria-label="Probability represented by the shaded entropy region" d={fillPath} fill={VAR_COLORS.primary} opacity={0.15} />}
            <path data-drag-variable="p" aria-label="Probability on the entropy curve" d={linePath} fill="none" stroke="#1e40af" strokeWidth={2.5} />

            <line x1={frame.plotLeft} x2={frame.plotRight} y1={frame.yScale(1)} y2={frame.yScale(1)} stroke="#f59e0b" strokeDasharray="4 4" />
            <line x1={frame.xScale(0.5)} x2={frame.xScale(0.5)} y1={frame.plotTop} y2={frame.plotBottom} stroke="#f59e0b" strokeDasharray="4 4" />
            <g data-drag-variable="p" aria-label="Current probability and entropy">
              <line x1={frame.xScale(prob)} x2={frame.xScale(prob)} y1={frame.plotTop} y2={frame.plotBottom} stroke="#ef4444" strokeDasharray="4 3" />
              <circle cx={frame.xScale(prob)} cy={frame.yScale(entropy)} r={18} fill="transparent" />
              <circle cx={frame.xScale(prob)} cy={frame.yScale(entropy)} r={7} fill="#ef4444" stroke="white" strokeWidth={2} />
            </g>

            <text x={frame.plotRight - 4} y={frame.yScale(1) - 6} textAnchor="end" fontSize="11" fontWeight="600" fill="#f59e0b">
              {ultraCompact ? sceneCopy.ui.maxEntropyLine.ultraCompact : compact ? sceneCopy.ui.maxEntropyLine.compact : sceneCopy.ui.maxEntropyLine.full}
            </text>

            {xTicks.map((tick) => (
              <g key={`tick-x-${tick}`}>
                <line x1={frame.xScale(tick)} x2={frame.xScale(tick)} y1={frame.plotBottom} y2={frame.plotBottom + 6} stroke="var(--scene-hair)" />
                <text x={frame.xScale(tick)} y={frame.plotBottom + 18} textAnchor="middle" fontSize="12" fill="#94a3b8">
                  {tick.toFixed(1)}
                </text>
              </g>
            ))}
            {yTicks.map((tick) => (
              <g key={`tick-y-${tick}`}>
                <line x1={frame.plotLeft - 6} x2={frame.plotLeft} y1={frame.yScale(tick)} y2={frame.yScale(tick)} stroke="var(--scene-hair)" />
                <text x={frame.plotLeft - 10} y={frame.yScale(tick) + 4} textAnchor="end" fontSize="12" fill="#94a3b8">
                  {tick.toFixed(1)}
                </text>
              </g>
            ))}

            <text x={(frame.plotLeft + frame.plotRight) / 2} y={frame.height - 8} textAnchor="middle" fontSize="13" fill="#94a3b8">
              {compact ? sceneCopy.ui.axisProbability.compact : sceneCopy.ui.axisProbability.full}
            </text>
            <text
              x={16}
              y={(frame.plotTop + frame.plotBottom) / 2}
              textAnchor="middle"
              fontSize="13"
              fill="#94a3b8"
              transform={`rotate(-90 16 ${(frame.plotTop + frame.plotBottom) / 2})`}
            >
              {compact ? sceneCopy.ui.axisEntropy.compact : sceneCopy.ui.axisEntropy.full}
            </text>
          </svg>
        </div>

        {/* Coin flip simulator + entropy display */}
        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 px-4 py-3 dark:border-slate-700">
          {/* Coin display */}
          <div
            data-drag-variable="p"
            aria-label="Probability of heads for future coin flips"
            className="flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold text-white"
            style={{
              backgroundColor: lastOutcome === "H" ? "#3b82f6" : lastOutcome === "T" ? "#10b981" : "var(--scene-control)",
              color: lastOutcome ? "white" : "var(--scene-muted)",
            }}
          >
            {lastOutcome ?? "?"}
          </div>

          {/* Buttons */}
          <button
            onClick={handleFlip}
            className={`rounded-lg bg-ocean font-semibold text-white transition-colors hover:bg-blue-900 ${compact ? "px-3 py-1.5 text-xs" : "px-4 py-1.5 text-sm"}`}
          >
            {sceneCopy.ui.buttons.flip}
          </button>
          <button
            onClick={handleReset}
            className={`rounded-lg bg-slate-500 font-semibold text-white transition-colors hover:bg-slate-600 ${compact ? "px-3 py-1.5 text-xs" : "px-4 py-1.5 text-sm"}`}
          >
            {sceneCopy.ui.buttons.reset}
          </button>

          {/* Tally */}
          <div className={`flex flex-wrap gap-3 font-semibold ${ultraCompact ? "text-[11px]" : compact ? "text-xs" : "text-sm"}`}>
            <span data-drag-variable="p" aria-label="Heads tally; adjust probability for future flips" className="text-blue-600">H: {heads}</span>
            <span data-drag-variable="p" data-drag-direction="-1" aria-label="Tails tally; adjust probability of tails for future flips" className="text-emerald-600">T: {tails}</span>
            <span className="text-slate-500">
              {ultraCompact
                ? `${flips.length}`
                : compact
                  ? interpolateSceneCopy(sceneCopy.ui.tally.compactTotal, { count: flips.length })
                  : interpolateSceneCopy(sceneCopy.ui.tally.fullTotal, { count: flips.length })}
            </span>
          </div>

          {/* Surprise */}
          <div className={`ml-auto flex flex-col ${compact ? "w-full text-[11px]" : "text-xs"}`}>
            <span data-drag-variable="p" data-drag-direction="-1" aria-label="Heads surprise; drag right to reduce probability of heads" className="text-blue-600">
              {ultraCompact
                ? interpolateSceneCopy(sceneCopy.ui.surprise.headsUltraCompact, { value: surpriseH === Infinity ? "\u221E" : surpriseH.toFixed(2) })
                : compact
                  ? interpolateSceneCopy(sceneCopy.ui.surprise.headsCompact, { value: surpriseH === Infinity ? "\u221E" : surpriseH.toFixed(2) })
                  : interpolateSceneCopy(sceneCopy.ui.surprise.headsFull, { value: surpriseH === Infinity ? "\u221E" : surpriseH.toFixed(2) })}
            </span>
            <span data-drag-variable="p" aria-label="Tails surprise controlled by probability of heads" className="text-emerald-600">
              {ultraCompact
                ? interpolateSceneCopy(sceneCopy.ui.surprise.tailsUltraCompact, { value: surpriseT === Infinity ? "\u221E" : surpriseT.toFixed(2) })
                : compact
                  ? interpolateSceneCopy(sceneCopy.ui.surprise.tailsCompact, { value: surpriseT === Infinity ? "\u221E" : surpriseT.toFixed(2) })
                  : interpolateSceneCopy(sceneCopy.ui.surprise.tailsFull, { value: surpriseT === Infinity ? "\u221E" : surpriseT.toFixed(2) })}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
