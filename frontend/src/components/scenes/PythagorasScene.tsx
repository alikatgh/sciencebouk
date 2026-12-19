import type { ReactElement } from "react"
import { useEffect, useRef } from "react"
import { select } from "d3-selection"
import { drag, type D3DragEvent } from "d3-drag"
import { TeachableEquation } from "../teaching/TeachableEquation"
import { useLessonCopy } from "../teaching/lessonContent"
import type { Variable, LessonStep, GlossaryTerm } from "../teaching/types"
import { VAR_COLORS } from "../teaching/types"
import { interpolateSceneCopy, useSceneCopy } from "../../data/sceneCopy"
import { readScenePalette, SCENE_STAGE_CLASS } from "./sceneTheme"


const FONT = "Manrope, sans-serif"
const glossary: GlossaryTerm[] = [
  {
    words: ["hypotenuse"],
    highlightClass: "sq-c",
    color: "#ef4444",
    tooltip: "The longest side, opposite the right angle",
  },
  {
    words: ["right angle", "right triangle"],
    highlightClass: "right-angle",
    color: "#64748b",
    tooltip: "The 90° corner",
  },
  {
    words: ["square", "squares", "area"],
    highlightClass: "all-squares",
    color: "#8b5cf6",
    tooltip: "Area squares attached to each side",
  },
  {
    words: ["triangle"],
    highlightClass: "tri",
    color: "#334155",
    tooltip: "The right triangle",
  },
  {
    words: ["ramp"],
    highlightClass: "sq-c",
    color: "#ef4444",
    tooltip: "The ramp length equals the hypotenuse",
  },
]

const variables: Variable[] = [
  { name: 'a', symbol: 'a', latex: 'a', value: 3, min: 1, max: 12, step: 0.5, color: VAR_COLORS.primary, description: 'Vertical side' },
  { name: 'b', symbol: 'b', latex: 'b', value: 4, min: 1, max: 12, step: 0.5, color: VAR_COLORS.secondary, description: 'Horizontal side' },
  { name: 'c', symbol: 'c', latex: 'c', value: 5, min: 0, max: 20, step: 0.01, color: VAR_COLORS.result, constant: true, description: 'Hypotenuse' },
]

function buildLessons(lessonCopy: Record<string, Pick<LessonStep, "instruction" | "hint" | "insight">>): LessonStep[] {
  return [
  {
    id: 'touch',
    instruction: lessonCopy.touch.instruction,
    hint: lessonCopy.touch.hint,
    highlightElements: ['a'],
    unlockedVariables: ['a'],
    lockedVariables: ['b'],
    successCondition: { type: 'variable_changed', target: 'a' },
    celebration: 'subtle',
    insight: lessonCopy.touch.insight,
  },
  {
    id: 'squares',
    instruction: lessonCopy.squares.instruction,
    hint: lessonCopy.squares.hint,
    highlightElements: ['a', 'b'],
    unlockedVariables: ['a', 'b'],
    successCondition: { type: 'variable_changed', target: 'b' },
    celebration: 'subtle',
    insight: lessonCopy.squares.insight,
  },
  {
    id: 'classic',
    instruction: lessonCopy.classic.instruction,
    hint: lessonCopy.classic.hint,
    highlightElements: ['a', 'b'],
    unlockedVariables: ['a', 'b'],
    successCondition: {
      type: 'value_reached', target: 'a', value: 3, tolerance: 0,
      additionalTargets: [{ target: 'b', value: 4, tolerance: 0 }],
    },
    celebration: 'big',
    insight: lessonCopy.classic.insight,
  },
  ]
}

export function PythagorasScene(): ReactElement {
  const lessonCopy = useLessonCopy("pythagoras")
  const sceneCopy = useSceneCopy("pythagoras")
  const lessons = buildLessons(lessonCopy)
  return (
    <TeachableEquation
      hook="You need to build a ramp. The step is 3 feet high, the base starts 4 feet away. How long is the ramp?"
      hookAction="Drag the sides of the triangle to see a² + b² always equals c²."
      formula="{a}² + {b}² = {c}²"
      variables={variables}
      lessonSteps={lessons}
      buildLiveFormula={(v) => {
        const c = Math.sqrt(v.a * v.a + v.b * v.b)
        return `{\\color{#3b82f6}${v.a.toFixed(1)}}^2 + {\\color{#f59e0b}${v.b.toFixed(1)}}^2 = {\\color{#ef4444}${c.toFixed(2)}}^2`
      }}
      buildResultLine={(v) => {
        const a2 = v.a * v.a, b2 = v.b * v.b
        return `${fmtArea(a2)} + ${fmtArea(b2)} = ${fmtArea(a2 + b2)} \\;\\checkmark`
      }}
      describeResult={(v) => {
        const c = Math.sqrt(v.a * v.a + v.b * v.b)
        if (c < 2) return sceneCopy.description.smallTriangle
        if (c > 8) return sceneCopy.description.longHypotenuse
        return interpolateSceneCopy(sceneCopy.description.rampLength, { length: c.toFixed(1) })
      }}
      presets={[
        { label: "3-4-5", values: { a: 3, b: 4 } },
        { label: "5-12-13", values: { a: 5, b: 12 } },
        { label: "Ladder", values: { a: 2, b: 6 } },
      ]}
      glossary={glossary}
    >
      {({ vars, setVar, highlightedVar, setHighlightedVar, highlightedTerm }) => {
        const c = Math.sqrt(vars.a * vars.a + vars.b * vars.b)
        return (
          <D3Pythagoras
            a={vars.a} b={vars.b} c={c}
            highlightedTerm={highlightedTerm}
            onVarChange={setVar}
            highlightedVar={highlightedVar}
            onHighlight={setHighlightedVar}
          />
        )
      }}
    </TeachableEquation>
  )
}

interface Props {
  a: number; b: number; c: number
  highlightedTerm?: string | null
  onVarChange: (name: string, value: number) => void
  highlightedVar: string | null
  onHighlight: (name: string | null) => void
}

/**
 * Compute the 4 corners of the c² square (rotated, attached to hypotenuse).
 * Outward perpendicular unit vector = (a, -b) / c in SVG coords.
 */
function cSquareCorners(
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  a: number, b: number, s: number,
) {
  const dx = a * s
  const dy = -b * s
  return [
    p2,
    p1,
    { x: p1.x + dx, y: p1.y + dy },
    { x: p2.x + dx, y: p2.y + dy },
  ]
}

export function computeLayout(a: number, b: number, W: number, H: number) {
  a = Math.max(0.01, a)
  b = Math.max(0.01, b)
  const c = Math.sqrt(a * a + b * b)
  const compact = W < 460 || H < 380
  const ultraCompact = W < 390 || H < 340
  const PAD = ultraCompact ? 14 : compact ? 18 : 40

  // Bounding box in data coords (right-angle at origin, a up, b right)
  // sq-a extends left by a, sq-b extends down by b
  // sq-c extends upper-right: corners at (b+a, -b) and (a, -a-b)
  const cSq = [
    { x: 0, y: -a },
    { x: b, y: 0 },
    { x: b + a, y: -b },
    { x: a, y: -a - b },
  ]

  const allX = [-a, 0, b, ...cSq.map(p => p.x)]
  const allY = [-a, 0, b, ...cSq.map(p => p.y)]

  // Add extra margin for labels (labels extend ~30px beyond geometry)
  const labelMargin = ultraCompact ? 0.55 : compact ? 0.85 : 2 // data units extra

  const minX = Math.min(...allX) - labelMargin
  const maxX = Math.max(...allX) + labelMargin
  const minY = Math.min(...allY) - labelMargin
  const maxY = Math.max(...allY) + labelMargin

  const totalW = maxX - minX
  const totalH = maxY - minY

  const availW = W - PAD * 2
  const availH = H - PAD * 2

  const s = Math.min(availW / totalW, availH / totalH)

  const ox = PAD + (availW - totalW * s) / 2 + (-minX) * s
  const oy = PAD + (availH - totalH * s) / 2 + (-minY) * s

  return { s, ox, oy, c, compact, ultraCompact }
}

export type SideLabelPoint = {
  x: number
  y: number
  text: string
  anchor: "start" | "middle" | "end"
  baseline: "middle" | "auto"
  visible: boolean
}

/**
 * Place a/b/c on the triangle edges, not in the interior.
 * The old offsets were `max(20, s * 0.8)` toward the incenter, so on a
 * typical 3-4-5 canvas the three labels stacked on top of each other.
 */
export function sideLabelLayout(
  aVal: number,
  bVal: number,
  cVal: number,
  s: number,
  ox: number,
  oy: number,
  compact: boolean,
  ultraCompact: boolean,
): { a: SideLabelPoint; b: SideLabelPoint; c: SideLabelPoint } {
  const p0 = { x: ox, y: oy }
  const p1 = { x: ox + bVal * s, y: oy }
  const p2 = { x: ox, y: oy - aVal * s }
  // Pixel offset from the edge — not a fraction of s, which grows with the
  // figure and pulls every label into the same interior point.
  const edge = ultraCompact ? 8 : compact ? 11 : 14
  const cEdge = ultraCompact ? 10 : compact ? 12 : 22
  const aText = ultraCompact ? `a${fmt(aVal)}` : compact ? `a ${fmt(aVal)}` : `a = ${fmt(aVal)}`
  const bText = ultraCompact ? `b${fmt(bVal)}` : compact ? `b ${fmt(bVal)}` : `b = ${fmt(bVal)}`
  // Outward unit normal from the hypotenuse toward the c² square (SVG coords).
  const nX = aVal / cVal
  const nY = -(bVal / cVal)

  return {
    a: {
      x: p0.x + edge,
      y: (p0.y + p2.y) / 2,
      text: aText,
      anchor: "start",
      baseline: "middle",
      visible: true,
    },
    b: {
      x: (p0.x + p1.x) / 2,
      y: p0.y - edge,
      text: bText,
      anchor: "middle",
      baseline: "auto",
      visible: true,
    },
    c: {
      x: (p1.x + p2.x) / 2 + nX * cEdge,
      y: (p1.y + p2.y) / 2 + nY * cEdge,
      text: compact ? "" : `c = ${cVal.toFixed(1)}`,
      anchor: "middle",
      baseline: "middle",
      visible: !compact,
    },
  }
}

function D3Pythagoras({ a, b, highlightedTerm, onVarChange, highlightedVar, onHighlight }: Props): ReactElement {
  const containerRef = useRef<HTMLDivElement>(null)
  const onVarChangeRef = useRef(onVarChange)
  const onHighlightRef = useRef(onHighlight)
  onVarChangeRef.current = onVarChange
  onHighlightRef.current = onHighlight

  // Live values during drag — bypasses React render cycle for 60fps SVG
  const liveRef = useRef({ a, b })
  const draggingRef = useRef(false)
  // Store the update function so external effects can call it
  const updateRef = useRef<((aVal: number, bVal: number) => void) | null>(null)

  // Sync React props → SVG when not dragging (handles presets, lesson steps)
  useEffect(() => {
    if (draggingRef.current) return
    liveRef.current = { a, b }
    updateRef.current?.(a, b)
  }, [a, b])

  // Highlight rings (lightweight attr toggle, no SVG rebuild)
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const svg = select(el).select("svg")
    svg.select(".handle-a-ring").attr("opacity", highlightedVar === 'a' ? 0.6 : 0)
    svg.select(".handle-b-ring").attr("opacity", highlightedVar === 'b' ? 0.6 : 0)
  }, [highlightedVar])

  // Glossary term highlighting (lightweight attr toggle)
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const g = select(el).select("svg g")
    const pal = readScenePalette(el)
    // Reset
    g.select(".sq-a").attr("stroke-width", 1.5).attr("stroke", VAR_COLORS.primary)
    g.select(".sq-b").attr("stroke-width", 1.5).attr("stroke", VAR_COLORS.secondary)
    g.select(".sq-c").attr("stroke-width", 1.5).attr("stroke", VAR_COLORS.result)
    g.select(".tri").attr("stroke-width", 2.5).attr("stroke", pal.ink)
    g.select(".right-angle").attr("stroke-width", 1.5).attr("stroke", pal.faint)

    if (highlightedTerm === "sq-c") g.select(".sq-c").attr("stroke-width", 4)
    if (highlightedTerm === "tri") g.select(".tri").attr("stroke-width", 4)
    if (highlightedTerm === "all-squares") {
      g.select(".sq-a").attr("stroke-width", 4)
      g.select(".sq-b").attr("stroke-width", 4)
      g.select(".sq-c").attr("stroke-width", 4)
    }
    if (highlightedTerm === "right-angle") g.select(".right-angle").attr("stroke-width", 3).attr("stroke", "#ef4444")
  }, [highlightedTerm])

  // ═══════════════════════════════════════════════════════════════
  // Main SVG — created ONCE, rebuilt only on container resize.
  // Drag updates go through updateGeometry() directly, not React.
  // ═══════════════════════════════════════════════════════════════
  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    let currentW = 0
    let currentH = 0

    function buildSVG() {
      if (!el) return
      select(el).select("svg").remove()

      const rect = el.getBoundingClientRect()
      const W = Math.round(rect.width) || 800
      const H = Math.round(rect.height) || 500

      if (W < 100 || H < 100) return
      currentW = W
      currentH = H

      const svg = select(el)
        .append("svg")
        .attr("width", W)
        .attr("height", H)
        .style("display", "block")
      const pal = readScenePalette(el)

      const g = svg.append("g")

      // ── Create all elements with classes (positions set by updateGeometry) ──

      // Squares (drawn behind triangle)
      g.append("rect").attr("class", "sq-a").attr("rx", 3)
        .attr("data-drag-variable", "a").attr("data-drag-axis", "y").attr("aria-label", "Vertical side a and its square")
        .attr("fill", VAR_COLORS.primary).attr("fill-opacity", 0.18).attr("stroke", VAR_COLORS.primary).attr("stroke-width", 1.5)
      g.append("text").attr("class", "sq-a-text")
        .attr("data-drag-variable", "a").attr("data-drag-axis", "y").attr("aria-label", "Change vertical side a using its area")
        .attr("text-anchor", "middle").attr("dominant-baseline", "middle")
        .attr("font-family", FONT).attr("font-weight", 700).attr("fill", VAR_COLORS.primary)

      g.append("rect").attr("class", "sq-b").attr("rx", 3)
        .attr("data-drag-variable", "b").attr("aria-label", "Horizontal side b and its square")
        .attr("fill", VAR_COLORS.secondary).attr("fill-opacity", 0.18).attr("stroke", VAR_COLORS.secondary).attr("stroke-width", 1.5)
      g.append("text").attr("class", "sq-b-text")
        .attr("data-drag-variable", "b").attr("aria-label", "Change horizontal side b using its area")
        .attr("text-anchor", "middle").attr("dominant-baseline", "middle")
        .attr("font-family", FONT).attr("font-weight", 700).attr("fill", VAR_COLORS.secondary)

      g.append("polygon").attr("class", "sq-c")
        .attr("data-drag-variable", "b").attr("data-drag-variable-y", "a").attr("aria-label", "Change triangle sides using the hypotenuse square")
        .attr("fill", VAR_COLORS.result).attr("fill-opacity", 0.16).attr("stroke", VAR_COLORS.result).attr("stroke-width", 1.5)
      g.append("text").attr("class", "sq-c-text")
        .attr("data-drag-variable", "b").attr("data-drag-variable-y", "a").attr("aria-label", "Change triangle sides using their combined area")
        .attr("text-anchor", "middle").attr("dominant-baseline", "middle")
        .attr("font-family", FONT).attr("font-weight", 700).attr("fill", VAR_COLORS.result)

      // Triangle (on top of squares)
      g.append("polygon").attr("class", "tri")
        .attr("data-drag-variable", "b").attr("data-drag-variable-y", "a").attr("aria-label", "Triangle: drag horizontally for b and vertically for a")
        .attr("fill", pal.surfaceSubtle).attr("fill-opacity", 0.92)
        .attr("stroke", pal.ink).attr("stroke-width", 2.5).attr("stroke-linejoin", "round")

      // Right-angle marker
      g.append("path").attr("class", "right-angle")
        .attr("fill", "none").attr("stroke", "#94a3b8").attr("stroke-width", 1.5)

      // Side labels
      g.append("text").attr("class", "label-a")
        .attr("data-drag-variable", "a").attr("data-drag-axis", "y").attr("aria-label", "Vertical side a")
        .attr("text-anchor", "start").attr("dominant-baseline", "middle")
        .attr("font-family", FONT).attr("font-weight", 800).attr("fill", VAR_COLORS.primary)
      g.append("text").attr("class", "label-b")
        .attr("data-drag-variable", "b").attr("aria-label", "Horizontal side b")
        .attr("text-anchor", "middle").attr("dominant-baseline", "auto")
        .attr("font-family", FONT).attr("font-weight", 800).attr("fill", VAR_COLORS.secondary)
      g.append("text").attr("class", "label-c")
        .attr("data-drag-variable", "b").attr("data-drag-variable-y", "a").attr("aria-label", "Change the sides that determine the hypotenuse")
        .attr("text-anchor", "middle").attr("dominant-baseline", "middle")
        .attr("font-family", FONT).attr("font-weight", 800).attr("fill", VAR_COLORS.result)

      // Drag handles
      const hA = g.append("g").attr("class", "handle-a").style("cursor", "ns-resize").style("touch-action", "none")
        .attr("data-scene-drag", "native").attr("data-drag-variable", "a").attr("data-drag-axis", "y").attr("aria-label", "Vertical side a")
      hA.append("circle").attr("class", "handle-a-hit").attr("r", 30).attr("fill", "transparent")
      hA.append("circle").attr("class", "handle-a-dot").attr("r", 8)
        .attr("fill", VAR_COLORS.primary).attr("stroke", "white").attr("stroke-width", 2.5)
      hA.append("circle").attr("class", "handle-a-ring").attr("r", 18)
        .attr("fill", "none").attr("stroke", VAR_COLORS.primary)
        .attr("stroke-width", 2).attr("stroke-dasharray", "5 3").attr("opacity", 0)

      const hB = g.append("g").attr("class", "handle-b").style("cursor", "ew-resize").style("touch-action", "none")
        .attr("data-scene-drag", "native").attr("data-drag-variable", "b").attr("aria-label", "Horizontal side b")
      hB.append("circle").attr("class", "handle-b-hit").attr("r", 30).attr("fill", "transparent")
      hB.append("circle").attr("class", "handle-b-dot").attr("r", 8)
        .attr("fill", VAR_COLORS.secondary).attr("stroke", "white").attr("stroke-width", 2.5)
      hB.append("circle").attr("class", "handle-b-ring").attr("r", 18)
        .attr("fill", "none").attr("stroke", VAR_COLORS.secondary)
        .attr("stroke-width", 2).attr("stroke-dasharray", "5 3").attr("opacity", 0)

      // ── updateGeometry: repositions everything from a,b WITHOUT React ──
      function updateGeometry(aVal: number, bVal: number) {
        aVal = Math.max(0.01, aVal)
        bVal = Math.max(0.01, bVal)
        const cVal = Math.sqrt(aVal * aVal + bVal * bVal)
        const { s, ox, oy, compact, ultraCompact } = computeLayout(aVal, bVal, W, H)

        const fs = ultraCompact
          ? Math.max(8, Math.min(10, Math.min(W, H) / 36))
          : compact
          ? Math.max(9, Math.min(12, Math.min(W, H) / 34))
          : Math.max(12, Math.min(20, Math.min(W, H) / 30))
        const lfs = ultraCompact
          ? Math.max(10, Math.min(12, fs * 1.05))
          : compact
          ? Math.max(11, Math.min(14, fs * 1.08))
          : Math.max(14, Math.min(20, fs * 1.1))

        const p0 = { x: ox, y: oy }
        const p1 = { x: ox + bVal * s, y: oy }
        const p2 = { x: ox, y: oy - aVal * s }
        const cSq = cSquareCorners(p1, p2, aVal, bVal, s)

        // Square a
        const a2 = aVal * aVal
        const b2 = bVal * bVal
        const c2 = a2 + b2
        g.select(".sq-a")
          .attr("x", p0.x - aVal * s).attr("y", p0.y - aVal * s)
          .attr("width", aVal * s).attr("height", aVal * s)
        g.select(".sq-a-text")
          .attr("x", p0.x - aVal * s / 2).attr("y", p0.y - aVal * s / 2)
          .attr("font-size", fs).text(ultraCompact ? fmtArea(a2) : compact ? "a²" : `a² = ${fmtArea(a2)}`)

        // Square b
        g.select(".sq-b")
          .attr("x", p0.x).attr("y", p0.y)
          .attr("width", bVal * s).attr("height", bVal * s)
        g.select(".sq-b-text")
          .attr("x", p0.x + bVal * s / 2).attr("y", p0.y + bVal * s / 2)
          .attr("font-size", fs).text(ultraCompact ? fmtArea(b2) : compact ? "b²" : `b² = ${fmtArea(b2)}`)

        // Square c
        g.select(".sq-c")
          .attr("points", cSq.map(p => `${p.x},${p.y}`).join(" "))
        const cCenter = { x: avg(cSq, 'x'), y: avg(cSq, 'y') }
        g.select(".sq-c-text")
          .attr("x", cCenter.x).attr("y", cCenter.y)
          .attr("font-size", fs).text(ultraCompact ? fmtArea(c2) : compact ? "c²" : `c² = ${fmtArea(c2)}`)

        // Triangle
        g.select(".tri")
          .attr("points", `${p0.x},${p0.y} ${p1.x},${p1.y} ${p2.x},${p2.y}`)

        // Right-angle marker
        const ra = Math.min(14, s * 0.8)
        g.select(".right-angle")
          .attr("d", `M${p0.x + ra},${p0.y} L${p0.x + ra},${p0.y - ra} L${p0.x},${p0.y - ra}`)

        // Side labels sit on the edges. c is offset outward into the c² square
        // so a/b/c never share the triangle interior.
        const labels = sideLabelLayout(aVal, bVal, cVal, s, ox, oy, compact, ultraCompact)
        g.select(".label-a")
          .attr("x", labels.a.x).attr("y", labels.a.y)
          .attr("text-anchor", labels.a.anchor)
          .attr("dominant-baseline", labels.a.baseline)
          .attr("font-size", lfs).text(labels.a.text)
        g.select(".label-b")
          .attr("x", labels.b.x).attr("y", labels.b.y)
          .attr("text-anchor", labels.b.anchor)
          .attr("dominant-baseline", labels.b.baseline)
          .attr("font-size", lfs).text(labels.b.text)
        g.select(".label-c")
          .attr("x", labels.c.x).attr("y", labels.c.y)
          .attr("text-anchor", labels.c.anchor)
          .attr("dominant-baseline", labels.c.baseline)
          .attr("font-size", lfs)
          .attr("opacity", labels.c.visible ? 1 : 0)
          .text(labels.c.text)

        // Handle positions
        g.select(".handle-a-hit").attr("cx", p2.x).attr("cy", p2.y)
        g.select(".handle-a-dot").attr("cx", p2.x).attr("cy", p2.y)
        g.select(".handle-a-ring").attr("cx", p2.x).attr("cy", p2.y)

        g.select(".handle-b-hit").attr("cx", p1.x).attr("cy", p1.y)
        g.select(".handle-b-dot").attr("cx", p1.x).attr("cy", p1.y)
        g.select(".handle-b-ring").attr("cx", p1.x).attr("cy", p1.y)

        // Store layout for drag coordinate conversion
        layoutRef.s = s
        layoutRef.ox = ox
        layoutRef.oy = oy
      }

      // Layout ref for drag handlers (avoids closure stale data)
      const layoutRef = { s: 1, ox: 0, oy: 0 }

      // Expose for external sync
      updateRef.current = updateGeometry

      // Initial render
      updateGeometry(liveRef.current.a, liveRef.current.b)

      // ── D3 drag — updates SVG directly, syncs React only on end ──

      const dragA = drag<SVGGElement, unknown>()
        .on("start", () => { draggingRef.current = true })
        .on("drag", (event: D3DragEvent<SVGGElement, unknown, unknown>) => {
          const newA = Math.max(1, Math.min(12, (layoutRef.oy - event.y) / layoutRef.s))
          const snapped = Math.round(newA * 2) / 2
          liveRef.current.a = snapped
          updateGeometry(snapped, liveRef.current.b)
        })
        .on("end", () => {
          draggingRef.current = false
          onVarChangeRef.current('a', liveRef.current.a)
        })
      hA.call(dragA)

      const dragB = drag<SVGGElement, unknown>()
        .on("start", () => { draggingRef.current = true })
        .on("drag", (event: D3DragEvent<SVGGElement, unknown, unknown>) => {
          const newB = Math.max(1, Math.min(12, (event.x - layoutRef.ox) / layoutRef.s))
          const snapped = Math.round(newB * 2) / 2
          liveRef.current.b = snapped
          updateGeometry(liveRef.current.a, snapped)
        })
        .on("end", () => {
          draggingRef.current = false
          onVarChangeRef.current('b', liveRef.current.b)
        })
      hB.call(dragB)

      // Hover cross-highlighting
      hA.on("pointerenter", () => onHighlightRef.current('a'))
        .on("pointerleave", () => onHighlightRef.current(null))
      hB.on("pointerenter", () => onHighlightRef.current('b'))
        .on("pointerleave", () => onHighlightRef.current(null))
    }

    buildSVG()

    let rebuildScheduled = false
    let resizeRaf = 0
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const w = Math.round(entry.contentRect.width)
      const h = Math.round(entry.contentRect.height)
      if (w !== currentW || h !== currentH) {
        if (!rebuildScheduled) {
          rebuildScheduled = true
          resizeRaf = requestAnimationFrame(() => { rebuildScheduled = false; buildSVG() })
        }
      }
    })
    observer.observe(el)

    return () => {
      cancelAnimationFrame(resizeRaf)
      observer.disconnect()
      select(el).select("svg").remove()
      updateRef.current = null
    }
  }, []) // ← empty deps: SVG created once, rebuilt only on resize

  return (
    <div ref={containerRef} className={SCENE_STAGE_CLASS} />
  )
}

function fmt(n: number): string {
  return n % 1 === 0 ? n.toFixed(0) : n.toFixed(1)
}

function fmtArea(n: number): string {
  const rounded = Math.round(n * 100) / 100
  return Number.isInteger(rounded) ? rounded.toFixed(0) : Number(rounded.toFixed(2)).toString()
}

function avg(pts: { x: number; y: number }[], axis: 'x' | 'y'): number {
  return pts.reduce((sum, p) => sum + p[axis], 0) / pts.length
}
