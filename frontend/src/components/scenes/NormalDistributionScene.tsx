import type { ReactElement } from "react"
import { useCallback, useMemo, useState } from "react"
import { buildAreaPath, buildLinePath, getTicks, useChartFrame } from "../charts/simpleChart"
import { TeachableEquation } from "../teaching/TeachableEquation"
import { useLessonCopy } from "../teaching/lessonContent"
import type { Variable, LessonStep } from "../teaching/types"
import { VAR_COLORS } from "../teaching/types"
import { interpolateSceneCopy, useSceneCopy } from "../../data/sceneCopy"
import { SCENE_STAGE_CLASS } from "./sceneTheme"


function pdf(x: number, mu: number, sigma: number): number {
  return (1 / (sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-((x - mu) ** 2) / (2 * sigma ** 2))
}

const variables: Variable[] = [
  { name: "phi", symbol: "\u03A6", latex: "\\Phi", value: 0, min: 0, max: 1, step: 0.01, color: VAR_COLORS.result, constant: true, description: "Probability density" },
  { name: "mu", symbol: "\u03BC", latex: "\\mu", value: 0, min: -3, max: 3, step: 0.1, color: VAR_COLORS.primary, description: "Center of the bell curve" },
  { name: "sigma", symbol: "\u03C3", latex: "\\sigma", value: 1, min: 0.3, max: 3, step: 0.1, color: VAR_COLORS.secondary, description: "Width/spread of the curve" },
]

function buildLessons(lessonCopy: Record<string, Pick<LessonStep, "instruction" | "hint" | "insight">>): LessonStep[] {
  return [
  { id: "touch", instruction: lessonCopy.touch.instruction, hint: lessonCopy.touch.hint, highlightElements: ["mu"], unlockedVariables: ["mu"], lockedVariables: ["sigma"], successCondition: { type: "variable_changed", target: "mu" }, celebration: "subtle", insight: lessonCopy.touch.insight },
  { id: "width", instruction: lessonCopy.width.instruction, hint: lessonCopy.width.hint, highlightElements: ["sigma"], unlockedVariables: ["sigma"], lockedVariables: ["mu"], successCondition: { type: "variable_changed", target: "sigma" }, celebration: "subtle", insight: lessonCopy.width.insight },
  { id: "regions", instruction: lessonCopy.regions.instruction, hint: lessonCopy.regions.hint, highlightElements: ["mu", "sigma"], unlockedVariables: ["mu", "sigma"], successCondition: { type: "value_reached", target: "sigma", value: 1, tolerance: 0.2 }, celebration: "big", insight: lessonCopy.regions.insight },
  ]
}

export function NormalDistributionScene(): ReactElement {
  const lessonCopy = useLessonCopy("normal-distribution")
  const sceneCopy = useSceneCopy("normalDistribution")
  const lessons = buildLessons(lessonCopy)
  return (
    <TeachableEquation
      hook="In a class of 1000 students, how many score above 90%? This curve answers that."
      hookAction="Drag the center and width to see how scores spread."
      formula="{phi} = (1/\u221A(2\u03C0{sigma}\u00B2)) \u00D7 e^(-(x-{mu})\u00B2/(2{sigma}\u00B2))"
      variables={variables}
      lessonSteps={lessons}
      buildLiveFormula={(v) => {
        const peak = pdf(v.mu, v.mu, v.sigma)
        return `\\Phi = \\frac{1}{\\sqrt{2\\pi \\cdot {\\color{#f59e0b}${v.sigma.toFixed(1)}}^2}} e^{-\\frac{(x-{\\color{#3b82f6}${v.mu.toFixed(1)}})^2}{2\\cdot{\\color{#f59e0b}${v.sigma.toFixed(1)}}^2}} = {\\color{#ef4444}${peak.toFixed(3)}}`
      }}
      buildResultLine={(v) => interpolateSceneCopy(sceneCopy.resultLine.peak, {
        peak: pdf(v.mu, v.mu, v.sigma).toFixed(3),
      })}
      describeResult={(v) => {
        if (v.sigma <= 0.5) {
          return interpolateSceneCopy(sceneCopy.description.narrow, { sigma: v.sigma.toFixed(1) })
        }
        if (v.sigma >= 2.5) return sceneCopy.description.spreadOut
        return interpolateSceneCopy(sceneCopy.description.default, { sigma: v.sigma.toFixed(1) })
      }}
      presets={[
        { label: "Standard", values: { mu: 0, sigma: 1 } },
        { label: "Wide", values: { mu: 0, sigma: 2.5 } },
        { label: "Narrow", values: { mu: 0, sigma: 0.5 } },
      ]}
    >
      {({ vars, setVar, highlightedVar }) => (
        <NormalChart mu={vars.mu} sigma={vars.sigma} highlightedVar={highlightedVar} onVarChange={setVar} />
      )}
    </TeachableEquation>
  )
}

interface NormalChartProps {
  mu: number
  sigma: number
  highlightedVar: string | null
  onVarChange?: (name: string, value: number) => void
}

function NormalChart({ mu, sigma, highlightedVar, onVarChange }: NormalChartProps): ReactElement {
  const sceneCopy = useSceneCopy("normalDistribution")
  const [editingVar, setEditingVar] = useState<string | null>(null)
  const [editValue, setEditValue] = useState("")

  const xDomainMin = mu - 4 * sigma
  const xDomainMax = mu + 4 * sigma
  const peak = pdf(mu, mu, sigma)
  const frame = useChartFrame({
    margin: { top: 10, right: 20, bottom: 28, left: 56 },
    minHeight: 320,
    xDomain: [xDomainMin, xDomainMax],
    yDomain: [0, peak * 1.15],
  })

  const handleBadgeClick = useCallback((varName: string, currentValue: number) => {
    setEditingVar(varName)
    setEditValue(String(currentValue))
  }, [])

  const handleEditSubmit = useCallback(() => {
    if (editingVar && onVarChange) {
      const val = Number(editValue)
      if (!isNaN(val)) {
        if (editingVar === "mu") onVarChange("mu", Math.max(-3, Math.min(3, Math.round(val * 10) / 10)))
        if (editingVar === "sigma") onVarChange("sigma", Math.max(0.3, Math.min(3, Math.round(val * 10) / 10)))
      }
    }
    setEditingVar(null)
  }, [editingVar, editValue, onVarChange])

  const data = useMemo(() => {
    const xMin = mu - 4 * sigma
    const xMax = mu + 4 * sigma
    const step = (xMax - xMin) / 200
    const pts: Array<{ x: number; y: number; shade1?: number; shade2?: number; shade3?: number }> = []
    for (let x = xMin; x <= xMax; x += step) {
      const y = pdf(x, mu, sigma)
      const d = Math.abs(x - mu)
      pts.push({
        x: Math.round(x * 100) / 100,
        y,
        shade1: d <= sigma ? y : 0,
        shade2: d <= 2 * sigma ? y : 0,
        shade3: d <= 3 * sigma ? y : 0,
      })
    }
    return pts
  }, [mu, sigma])

  const muHighlighted = highlightedVar === "mu"
  const sigmaHighlighted = highlightedVar === "sigma"
  const compact = frame.width < 420
  const ultraCompact = frame.width < 380
  const xTicks = useMemo(() => getTicks([xDomainMin, xDomainMax], ultraCompact ? 4 : compact ? 6 : 8), [compact, ultraCompact, xDomainMin, xDomainMax])
  const yTicks = useMemo(() => getTicks([0, peak * 1.15], ultraCompact ? 3 : compact ? 4 : 5), [compact, peak, ultraCompact])
  const shade3Path = useMemo(() => buildAreaPath({
    data,
    xScale: frame.xScale,
    yScale: frame.yScale,
    x: (point) => point.x,
    y0: () => 0,
    y1: (point) => point.shade3,
  }), [data, frame.xScale, frame.yScale])
  const shade2Path = useMemo(() => buildAreaPath({
    data,
    xScale: frame.xScale,
    yScale: frame.yScale,
    x: (point) => point.x,
    y0: () => 0,
    y1: (point) => point.shade2,
  }), [data, frame.xScale, frame.yScale])
  const shade1Path = useMemo(() => buildAreaPath({
    data,
    xScale: frame.xScale,
    yScale: frame.yScale,
    x: (point) => point.x,
    y0: () => 0,
    y1: (point) => point.shade1,
  }), [data, frame.xScale, frame.yScale])
  const curvePath = useMemo(() => buildLinePath({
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
          {editingVar === "mu" ? (
            <input type="number" autoFocus value={editValue} onChange={(e) => setEditValue(e.target.value)}
              onBlur={handleEditSubmit} onKeyDown={(e) => { if (e.key === "Enter") handleEditSubmit(); if (e.key === "Escape") setEditingVar(null) }}
              className={`w-20 rounded-lg border-2 px-2 py-1 font-bold outline-none ${ultraCompact ? "text-[11px]" : compact ? "text-xs" : "text-sm"}`} style={{ borderColor: VAR_COLORS.primary, color: VAR_COLORS.primary }} />
          ) : (
            <button data-drag-variable="mu" aria-label="Adjust bell curve center" onClick={() => handleBadgeClick("mu", mu)} className={`cursor-text rounded-lg border font-bold transition hover:bg-slate-50 dark:hover:bg-slate-800 ${ultraCompact ? "px-2 py-1 text-[11px]" : compact ? "px-2.5 py-1 text-xs" : "px-3 py-1 text-sm"}`} style={{ borderColor: VAR_COLORS.primary, color: VAR_COLORS.primary }} type="button" title="Drag to adjust, or click to type a value">
              {"\u03BC"} = {mu.toFixed(1)}
            </button>
          )}
          {editingVar === "sigma" ? (
            <input type="number" autoFocus value={editValue} onChange={(e) => setEditValue(e.target.value)}
              onBlur={handleEditSubmit} onKeyDown={(e) => { if (e.key === "Enter") handleEditSubmit(); if (e.key === "Escape") setEditingVar(null) }}
              className={`w-20 rounded-lg border-2 px-2 py-1 font-bold outline-none ${ultraCompact ? "text-[11px]" : compact ? "text-xs" : "text-sm"}`} style={{ borderColor: VAR_COLORS.secondary, color: VAR_COLORS.secondary }} />
          ) : (
            <button data-drag-variable="sigma" aria-label="Adjust bell curve spread" onClick={() => handleBadgeClick("sigma", sigma)} className={`cursor-text rounded-lg border font-bold transition hover:bg-slate-50 dark:hover:bg-slate-800 ${ultraCompact ? "px-2 py-1 text-[11px]" : compact ? "px-2.5 py-1 text-xs" : "px-3 py-1 text-sm"}`} style={{ borderColor: VAR_COLORS.secondary, color: VAR_COLORS.secondary }} type="button" title="Drag to adjust, or click to type a value">
              {"\u03C3"} = {sigma.toFixed(1)}
            </button>
          )}
          <span data-drag-variable="sigma" data-drag-axis="y" data-drag-direction="-1" aria-label="Adjust bell curve peak by changing spread" className={`ml-auto rounded-lg border border-slate-200 font-extrabold dark:border-slate-600 ${ultraCompact ? "px-2 py-1 text-[11px]" : compact ? "px-2.5 py-1 text-xs" : "px-3 py-1 text-sm"}`} style={{ color: VAR_COLORS.result }}>
            {ultraCompact
              ? interpolateSceneCopy(sceneCopy.ui.peakBadge.ultraCompact, { peak: pdf(mu, mu, sigma).toFixed(3) })
              : interpolateSceneCopy(sceneCopy.ui.peakBadge.full, { peak: pdf(mu, mu, sigma).toFixed(3) })}
          </span>
        </div>

        {/* Chart */}
        <div ref={frame.containerRef} className="relative min-h-0 flex-1" style={{ minHeight: 300 }}>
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

            {shade3Path && <path data-drag-variable="sigma" aria-label="Adjust three standard deviation region" d={shade3Path} fill={VAR_COLORS.primary} opacity={0.1} />}
            {shade2Path && <path data-drag-variable="sigma" aria-label="Adjust two standard deviation region" d={shade2Path} fill={VAR_COLORS.primary} opacity={0.17} />}
            {shade1Path && <path data-drag-variable="sigma" aria-label="Adjust one standard deviation region" d={shade1Path} fill={VAR_COLORS.primary} opacity={0.25} />}
            <g data-drag-variable="mu" aria-label="Move bell curve center">
              <path d={curvePath} fill="none" stroke="transparent" strokeWidth={22} />
              <path d={curvePath} fill="none" stroke="var(--scene-ink)" strokeWidth={2.5} />
            </g>

            <g data-drag-variable="mu" aria-label="Move mean marker">
              <line x1={frame.xScale(mu)} x2={frame.xScale(mu)} y1={frame.plotTop} y2={frame.plotBottom} stroke="transparent" strokeWidth={22} />
              <line
                x1={frame.xScale(mu)}
                x2={frame.xScale(mu)}
                y1={frame.plotTop}
                y2={frame.plotBottom}
                stroke={muHighlighted ? VAR_COLORS.primary : "#3b82f6"}
                strokeWidth={muHighlighted ? 3 : 1.5}
                strokeDasharray="6 3"
              />
            </g>
            {[
              { offset: -1, label: "left standard deviation" },
              { offset: 1, label: "right standard deviation" },
              { offset: -2, label: "left two standard deviation" },
              { offset: 2, label: "right two standard deviation" },
            ].map(({ offset, label }) => (
              <g key={offset} data-drag-variable="sigma" data-drag-direction={offset < 0 ? "-1" : undefined} aria-label={`Adjust ${label} marker`}>
                <line x1={frame.xScale(mu + offset * sigma)} x2={frame.xScale(mu + offset * sigma)} y1={frame.plotTop} y2={frame.plotBottom} stroke="transparent" strokeWidth={22} />
                <line
                  x1={frame.xScale(mu + offset * sigma)}
                  x2={frame.xScale(mu + offset * sigma)}
                  y1={frame.plotTop}
                  y2={frame.plotBottom}
                  stroke={Math.abs(offset) === 1 ? sigmaHighlighted ? VAR_COLORS.secondary : "var(--scene-hair)" : "var(--scene-grid)"}
                  strokeDasharray={Math.abs(offset) === 1 ? "4 4" : "3 3"}
                />
              </g>
            ))}

            <text data-drag-variable="mu" aria-label="Move mean label" x={frame.xScale(mu)} y={frame.plotTop + 14} textAnchor="middle" fontSize={compact ? "12" : "13"} fontWeight="700" fill={VAR_COLORS.primary}>
              {ultraCompact ? `${mu.toFixed(1)}` : compact ? `μ ${mu.toFixed(1)}` : `μ = ${mu.toFixed(1)}`}
            </text>
            <text data-drag-variable="sigma" aria-label="Adjust standard deviation label" x={frame.xScale(mu + sigma)} y={frame.plotTop + 30} textAnchor="middle" fontSize="11" fill={VAR_COLORS.secondary}>
              {ultraCompact ? "σ" : "+1σ"}
            </text>
            {!compact && (
              <text data-drag-variable="sigma" aria-label="Adjust two standard deviation label" x={frame.xScale(mu + 2 * sigma)} y={frame.plotTop + 44} textAnchor="middle" fontSize="10" fill="#94a3b8">
                +2σ
              </text>
            )}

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
                  {tick.toFixed(2)}
                </text>
              </g>
            ))}
          </svg>
        </div>

        {/* Percentage labels */}
        <div className="flex flex-wrap items-center justify-center gap-4 border-t border-slate-100 px-4 py-2 text-[10px] font-medium dark:border-slate-700">
          <span data-drag-variable="sigma" aria-label="Adjust one standard deviation region" className="text-blue-600">{ultraCompact ? "1σ 68%" : compact ? "68%" : `1σ: 68.27%`}</span>
          <span data-drag-variable="sigma" aria-label="Adjust two standard deviation region" className="text-blue-400">{ultraCompact ? "2σ 95%" : compact ? "95%" : `2σ: 95.45%`}</span>
          <span data-drag-variable="sigma" aria-label="Adjust three standard deviation region" className="text-blue-300">{ultraCompact ? "3σ 99.7%" : compact ? "99.7%" : `3σ: 99.73%`}</span>
        </div>
      </div>
    </div>
  )
}
