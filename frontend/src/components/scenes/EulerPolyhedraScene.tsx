import type { ReactElement } from "react"
import { useEffect, useRef, useState } from "react"
import { drag, type D3DragEvent } from "d3-drag"
import { select, type Selection } from "d3-selection"
import { TeachableEquation } from "../teaching/TeachableEquation"
import { useLessonCopy } from "../teaching/lessonContent"
import type { Variable, LessonStep, SetEquationVariable } from "../teaching/types"
import { VAR_COLORS } from "../teaching/types"
import { useContainerSize } from "../../hooks/useContainerSize"
import { interpolateSceneCopy, useSceneCopy } from "../../data/sceneCopy"
import { readScenePalette, SCENE_STAGE_CLASS } from "./sceneTheme"


const F = "Manrope, sans-serif"

type Vec3 = [number, number, number]

interface PlatonicSolid {
  name: string
  vertices: Vec3[]
  edges: [number, number][]
  faces: number[][]
  V: number
  E: number
  F: number
}

const PHI = (1 + Math.sqrt(5)) / 2

const solids: PlatonicSolid[] = [
  {
    name: "Tetrahedron",
    V: 4, E: 6, F: 4,
    vertices: [
      [1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1],
    ],
    edges: [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]],
    faces: [[0,1,2],[0,1,3],[0,2,3],[1,2,3]],
  },
  {
    name: "Cube",
    V: 8, E: 12, F: 6,
    vertices: [
      [-1,-1,-1],[ 1,-1,-1],[ 1, 1,-1],[-1, 1,-1],
      [-1,-1, 1],[ 1,-1, 1],[ 1, 1, 1],[-1, 1, 1],
    ],
    edges: [
      [0,1],[1,2],[2,3],[3,0],
      [4,5],[5,6],[6,7],[7,4],
      [0,4],[1,5],[2,6],[3,7],
    ],
    faces: [
      [0,1,2,3],[4,5,6,7],
      [0,1,5,4],[2,3,7,6],
      [0,3,7,4],[1,2,6,5],
    ],
  },
  {
    name: "Octahedron",
    V: 6, E: 12, F: 8,
    vertices: [
      [1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],
    ],
    edges: [
      [0,2],[0,3],[0,4],[0,5],
      [1,2],[1,3],[1,4],[1,5],
      [2,4],[2,5],[3,4],[3,5],
    ],
    faces: [
      [0,2,4],[0,4,3],[0,3,5],[0,5,2],
      [1,2,4],[1,4,3],[1,3,5],[1,5,2],
    ],
  },
  {
    name: "Dodecahedron",
    V: 20, E: 30, F: 12,
    vertices: (() => {
      const p = PHI
      const ip = 1 / PHI
      return [
        [1,1,1],[1,1,-1],[1,-1,1],[1,-1,-1],
        [-1,1,1],[-1,1,-1],[-1,-1,1],[-1,-1,-1],
        [0,ip,p],[0,ip,-p],[0,-ip,p],[0,-ip,-p],
        [ip,p,0],[ip,-p,0],[-ip,p,0],[-ip,-p,0],
        [p,0,ip],[p,0,-ip],[-p,0,ip],[-p,0,-ip],
      ] as Vec3[]
    })(),
    edges: (() => {
      const p = PHI
      const ip = 1 / PHI
      const verts: Vec3[] = [
        [1,1,1],[1,1,-1],[1,-1,1],[1,-1,-1],
        [-1,1,1],[-1,1,-1],[-1,-1,1],[-1,-1,-1],
        [0,ip,p],[0,ip,-p],[0,-ip,p],[0,-ip,-p],
        [ip,p,0],[ip,-p,0],[-ip,p,0],[-ip,-p,0],
        [p,0,ip],[p,0,-ip],[-p,0,ip],[-p,0,-ip],
      ]
      const edges: [number, number][] = []
      const threshold = 2 / PHI + 0.01
      for (let i = 0; i < verts.length; i++) {
        for (let j = i + 1; j < verts.length; j++) {
          const dx = verts[i][0] - verts[j][0]
          const dy = verts[i][1] - verts[j][1]
          const dz = verts[i][2] - verts[j][2]
          const dist = Math.sqrt(dx*dx + dy*dy + dz*dz)
          if (dist < threshold) edges.push([i, j])
        }
      }
      return edges
    })(),
    faces: [
      [0,8,10,2,16],[0,16,17,1,12],[0,12,14,4,8],
      [1,9,11,3,17],[5,9,1,12,14],
      [2,10,6,15,13],[3,11,7,15,13],
      [4,8,10,6,18],[4,18,19,5,14],[5,19,7,11,9],
      [6,15,7,19,18],
      [2,16,17,3,13],
    ],
  },
  {
    name: "Icosahedron",
    V: 12, E: 30, F: 20,
    vertices: (() => {
      const p = PHI
      return [
        [0,1,p],[0,1,-p],[0,-1,p],[0,-1,-p],
        [1,p,0],[1,-p,0],[-1,p,0],[-1,-p,0],
        [p,0,1],[p,0,-1],[-p,0,1],[-p,0,-1],
      ] as Vec3[]
    })(),
    edges: (() => {
      const p = PHI
      const verts: Vec3[] = [
        [0,1,p],[0,1,-p],[0,-1,p],[0,-1,-p],
        [1,p,0],[1,-p,0],[-1,p,0],[-1,-p,0],
        [p,0,1],[p,0,-1],[-p,0,1],[-p,0,-1],
      ]
      const edges: [number, number][] = []
      const threshold = 2.02
      for (let i = 0; i < verts.length; i++) {
        for (let j = i + 1; j < verts.length; j++) {
          const dx = verts[i][0] - verts[j][0]
          const dy = verts[i][1] - verts[j][1]
          const dz = verts[i][2] - verts[j][2]
          const dist = Math.sqrt(dx*dx + dy*dy + dz*dz)
          if (dist < threshold) edges.push([i, j])
        }
      }
      return edges
    })(),
    faces: (() => {
      const p = PHI
      const verts: Vec3[] = [
        [0,1,p],[0,1,-p],[0,-1,p],[0,-1,-p],
        [1,p,0],[1,-p,0],[-1,p,0],[-1,-p,0],
        [p,0,1],[p,0,-1],[-p,0,1],[-p,0,-1],
      ]
      const edges: [number, number][] = []
      const threshold = 2.02
      for (let i = 0; i < verts.length; i++) {
        for (let j = i + 1; j < verts.length; j++) {
          const dx = verts[i][0] - verts[j][0]
          const dy = verts[i][1] - verts[j][1]
          const dz = verts[i][2] - verts[j][2]
          const dist = Math.sqrt(dx*dx + dy*dy + dz*dz)
          if (dist < threshold) edges.push([i, j])
        }
      }
      const adj = new Map<number, Set<number>>()
      for (const [a, b] of edges) {
        if (!adj.has(a)) adj.set(a, new Set())
        if (!adj.has(b)) adj.set(b, new Set())
        adj.get(a)!.add(b)
        adj.get(b)!.add(a)
      }
      const faces: number[][] = []
      for (const [a, b] of edges) {
        const common = [...adj.get(a)!].filter(n => adj.get(b)!.has(n))
        for (const c of common) {
          const tri = [a, b, c].sort((x, y) => x - y)
          if (!faces.some(f => f[0] === tri[0] && f[1] === tri[1] && f[2] === tri[2])) {
            faces.push(tri)
          }
        }
      }
      return faces
    })(),
  },
]

function shortSolidName(name: string): string {
  switch (name) {
    case "Tetrahedron":
      return "Tetra"
    case "Octahedron":
      return "Octa"
    case "Dodecahedron":
      return "Dodeca"
    case "Icosahedron":
      return "Icosa"
    default:
      return name
  }
}

function tinySolidName(name: string): string {
  switch (name) {
    case "Tetrahedron":
      return "Tet"
    case "Cube":
      return "Cube"
    case "Octahedron":
      return "Oct"
    case "Dodecahedron":
      return "Dod"
    case "Icosahedron":
      return "Ico"
    default:
      return shortSolidName(name)
  }
}

function rotateY(v: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]
}

function rotateX(v: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]
}

function project(v: Vec3, cx: number, cy: number, scale: number): [number, number] {
  const perspective = 5 / (5 + v[2])
  return [cx + v[0] * scale * perspective, cy + v[1] * scale * perspective]
}

const FACE_COLORS_LIGHT = [
  "#dbeafe", "#e0f2fe", "#cffafe", "#d1fae5", "#ede9fe", "#e0e7ff",
  "#bae6fd", "#ccfbf1", "#ddd6fe", "#bfdbfe", "#c7d2fe", "#a5f3fc",
]

const FACE_COLORS_DARK = [
  "#1e3a8a", "#1d4ed8", "#0f766e", "#3730a3", "#1e40af", "#0369a1",
  "#312e81", "#155e75", "#1e3a5f", "#1d4ed8", "#0e7490", "#2563eb",
]

const teachingVariables: Variable[] = [
  { name: 'V', symbol: 'V', latex: 'V', value: 8, min: 4, max: 20, step: 1, color: VAR_COLORS.primary, constant: true, description: 'Vertices (corners)' },
  { name: 'E', symbol: 'E', latex: 'E', value: 12, min: 6, max: 30, step: 1, color: VAR_COLORS.secondary, constant: true, description: 'Edges' },
  { name: 'F', symbol: 'F', latex: 'F', value: 6, min: 4, max: 20, step: 1, color: VAR_COLORS.tertiary, constant: true, description: 'Faces' },
]

function buildLessons(lessonCopy: Record<string, Pick<LessonStep, "instruction" | "hint" | "insight">>): LessonStep[] {
  return [
  {
    id: 'cube',
    instruction: lessonCopy.cube.instruction,
    hint: lessonCopy.cube.hint,
    highlightElements: ['V', 'E', 'F'],
    unlockedVariables: ['V', 'E', 'F'],
    successCondition: { type: 'clicked', target: 'select-cube' },
    celebration: 'subtle',
    insight: lessonCopy.cube.insight,
  },
  {
    id: 'try-others',
    instruction: lessonCopy["try-others"].instruction,
    hint: lessonCopy["try-others"].hint,
    highlightElements: ['V', 'E', 'F'],
    unlockedVariables: ['V', 'E', 'F'],
    successCondition: { type: 'variable_changed', target: 'V' },
    celebration: 'subtle',
    insight: lessonCopy["try-others"].insight,
  },
  {
    id: 'icosahedron',
    instruction: lessonCopy.icosahedron.instruction,
    hint: lessonCopy.icosahedron.hint,
    highlightElements: ['V', 'E', 'F'],
    unlockedVariables: ['V', 'E', 'F'],
    successCondition: { type: 'value_reached', target: 'V', value: 12, tolerance: 0.5 },
    celebration: 'big',
    insight: lessonCopy.icosahedron.insight,
  },
  ]
}

export function EulerPolyhedraScene(): ReactElement {
  const lessonCopy = useLessonCopy("euler-polyhedra")
  const sceneCopy = useSceneCopy("eulerPolyhedra")
  const teachingLessons = buildLessons(lessonCopy)
  return (
    <TeachableEquation
      hook="Count the corners, edges, and faces of any 3D shape you can imagine. Corners minus edges plus faces always equals 2. Always."
      hookAction="Tap different shapes and try to break the rule."
      formula="{V} - {E} + {F} = 2"
      variables={teachingVariables}
      lessonSteps={teachingLessons}
      buildLiveFormula={(v) => {
        return `{\\color{#3b82f6}${v.V}} - {\\color{#f59e0b}${v.E}} + {\\color{#10b981}${v.F}} = {\\color{#ef4444}${v.V - v.E + v.F}}`
      }}
      buildResultLine={(v) => {
        return `${v.V} - ${v.E} + ${v.F} = 2 \\;\\checkmark`
      }}
      describeResult={(v) => {
        const result = v.V - v.E + v.F
        if (result === 2) return sceneCopy.description.holds
        return interpolateSceneCopy(sceneCopy.description.default, { result })
      }}
      presets={[
        { label: "Tetrahedron", values: { V: 4, E: 6, F: 4 } },
        { label: "Cube", values: { V: 8, E: 12, F: 6 } },
        { label: "Icosahedron", values: { V: 12, E: 30, F: 20 } },
      ]}
    >
      {({ vars, setVar, onAction }) => (
        <D3EulerVisual counts={{ V: vars.V, E: vars.E, F: vars.F }} onUpdateVars={setVar} onAction={onAction} />
      )}
    </TeachableEquation>
  )
}

interface EulerVisualProps {
  counts: { V: number; E: number; F: number }
  onUpdateVars: SetEquationVariable
  onAction: (name: string) => void
}

function D3EulerVisual({ counts, onUpdateVars, onAction }: EulerVisualProps): ReactElement {
  const containerRef = useRef<HTMLDivElement>(null)
  const { width: W, height: H } = useContainerSize(containerRef)
  const svgSelRef = useRef<Selection<SVGSVGElement, unknown, null, undefined> | null>(null)
  const gRef = useRef<Selection<SVGGElement, unknown, null, undefined> | null>(null)
  const onUpdateVarsRef = useRef(onUpdateVars)
  onUpdateVarsRef.current = onUpdateVars
  const onActionRef = useRef(onAction)
  onActionRef.current = onAction

  const matchingIdx = solids.findIndex((solid) => solid.V === counts.V && solid.E === counts.E && solid.F === counts.F)
  const selectedIdxRef = useRef(matchingIdx >= 0 ? matchingIdx : 1)
  const [selectedIdx, setSelectedIdx] = useState(selectedIdxRef.current)
  const angleRef = useRef(0.55)
  const angleXRef = useRef(0.32)
  const autoRotateRef = useRef(true)
  const rafRef = useRef(0)
  const wRef = useRef(W)
  const hRef = useRef(H)
  const runningRef = useRef(false)

  // Retry, Replay and presets restore the parent counts. Reflect a complete
  // matching solid locally without reporting a new learner action or writing back.
  useEffect(() => {
    if (matchingIdx < 0 || matchingIdx === selectedIdxRef.current) return
    selectedIdxRef.current = matchingIdx
    setSelectedIdx(matchingIdx)
  }, [matchingIdx])

  const handleSelectSolid = (index: number) => {
    if (selectedIdxRef.current === index) return
    selectedIdxRef.current = index
    setSelectedIdx(index)
    const solid = solids[index]
    onUpdateVarsRef.current('V', solid.V)
    onUpdateVarsRef.current('E', solid.E)
    onUpdateVarsRef.current('F', solid.F)
    if (solid.name === "Cube") onActionRef.current('select-cube')
  }

  // Setup -- rebuilds on resize
  useEffect(() => {
    const container = containerRef.current
    if (!container || W < 100 || H < 100) return
    const compact = W < 480 || H < 360
    const ultraCompact = W < 380 || H < 310
    wRef.current = W
    hRef.current = H
    select(container).select("svg").remove()

    const pal = readScenePalette(container)

    const svg = select(container)
      .append("svg")
      .attr("width", W)
      .attr("height", H)
      .style("display", "block")
      .attr("role", "group")
      .attr("aria-label", "Euler polyhedra formula -- interactive 3D wireframes")

    svgSelRef.current = svg

    const g = svg.append("g").attr("class", "polyhedron-rotation")
      .attr("data-scene-drag", "native").attr("role", "group").attr("tabindex", 0)
      .attr("aria-label", "Rotate polyhedron with arrow keys or drag its faces, edges, vertices or readouts")
      .style("cursor", "grab").style("touch-action", "none")
    gRef.current = g

    // Wireframe group for faces, edges, vertices
    g.append("g").attr("class", "faces-group")
    g.append("g").attr("class", "edges-group")
    g.append("g").attr("class", "verts-group")

    // Roomy rotation target behind the actual marks so faces, edges, vertices,
    // and readouts all stay direct rotation targets.
    g.insert("rect", ":first-child").attr("class", "rotation-hit-area")
      .attr("x", 0).attr("y", 0)
      .attr("width", W).attr("height", H)
      .attr("fill", "transparent")
      .style("cursor", "grab")

    const rotateDrag = drag<SVGGElement, unknown>()
      .on("start", function () {
        select(this).style("cursor", "grabbing")
        if (document.activeElement === this) {
          this.blur()
        }
        autoRotateRef.current = false
      })
      .on("drag", (event: D3DragEvent<SVGGElement, unknown, unknown>) => {
        angleRef.current += event.dx * 0.01
        angleXRef.current += event.dy * 0.01
        renderWireframe()
      })
      .on("end", function () {
        select(this).style("cursor", "grab")
        autoRotateRef.current = true
      })

    g.call(rotateDrag)
      .on("pointerdown", function (event: PointerEvent) {
        if (event.pointerType !== "mouse" && event.pointerType !== "touch") return
        // Prevent browser focus rectangle around the entire SVG group on pointer interaction.
        event.preventDefault()
      })
      .on("keydown", (event: KeyboardEvent) => {
        const offsets: Record<string, [number, number]> = {
          ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15],
        }
        const offset = offsets[event.key]
        if (!offset) return
        event.preventDefault()
        angleRef.current += offset[0]
        angleXRef.current += offset[1]
        autoRotateRef.current = false
        renderWireframe()
      })

    // Compact V, E, F readout card in the bottom-left corner
    const ipW = ultraCompact ? 116 : compact ? 136 : 168
    const ipH = ultraCompact ? 112 : compact ? 126 : 146
    const ipX = ultraCompact ? 12 : 20
    const ipY = Math.max(12, H - ipH - (ultraCompact ? 12 : 20))
    g.append("rect").attr("class", "info-bg")
      .attr("x", ipX).attr("y", ipY).attr("width", ipW).attr("height", ipH)
      .attr("rx", 14)
      .attr("fill", pal.surfaceSubtle).attr("fill-opacity", 0.96)
      .attr("stroke", pal.hair).attr("stroke-width", 1.25)

    const metricX = ipX + (ultraCompact ? 12 : 16)
    const metricSize = ultraCompact ? 13 : compact ? 14 : 16
    const rowStep = ultraCompact ? 20 : compact ? 22 : 25
    const rowTop = ipY + (ultraCompact ? 22 : 26)
    g.append("text").attr("class", "v-label").attr("x", metricX).attr("y", rowTop)
      .attr("font-size", metricSize).attr("font-family", F).attr("font-weight", 700).attr("fill", VAR_COLORS.primary)
    g.append("text").attr("class", "e-label").attr("x", metricX).attr("y", rowTop + rowStep)
      .attr("font-size", metricSize).attr("font-family", F).attr("font-weight", 700).attr("fill", VAR_COLORS.secondary)
    g.append("text").attr("class", "f-label").attr("x", metricX).attr("y", rowTop + rowStep * 2)
      .attr("font-size", metricSize).attr("font-family", F).attr("font-weight", 700).attr("fill", VAR_COLORS.tertiary)

    const dividerY = rowTop + rowStep * 2 + (ultraCompact ? 10 : 13)
    g.append("line").attr("class", "info-divider")
      .attr("x1", ipX + 12).attr("y1", dividerY).attr("x2", ipX + ipW - 12).attr("y2", dividerY)
      .attr("stroke", pal.hair).attr("stroke-width", 1)
    g.append("text").attr("class", "euler-result").attr("x", ipX + ipW / 2).attr("y", dividerY + (ultraCompact ? 19 : 23))
      .attr("text-anchor", "middle")
      .attr("font-size", ultraCompact ? 13 : compact ? 15 : 17).attr("font-family", F).attr("font-weight", 800).attr("fill", pal.ink)
    g.append("text").attr("class", "euler-formula-label").attr("x", ipX + ipW / 2).attr("y", dividerY + (ultraCompact ? 34 : 40))
      .attr("text-anchor", "middle")
      .attr("font-size", ultraCompact ? 10 : 11).attr("font-family", F).attr("font-weight", 600).attr("fill", pal.muted)
      .text(ultraCompact ? "V-E+F=2" : "V - E + F = 2")

    // Shape name + drag hint aligned beneath the polyhedron center
    const labelCenterX = compact ? Math.max(ipX + ipW + 44, W * 0.62) : W * 0.56
    g.append("text").attr("class", "shape-name").attr("x", labelCenterX).attr("y", H - 34).attr("text-anchor", "middle")
      .attr("font-size", ultraCompact ? 15 : compact ? 17 : 19).attr("font-family", F).attr("font-weight", 700).attr("fill", pal.ink)

    g.append("text").attr("class", "drag-hint").attr("x", labelCenterX).attr("y", H - 14).attr("text-anchor", "middle")
      .attr("font-size", 12).attr("font-family", F).attr("fill", pal.muted)
      .text(ultraCompact ? "Drag to rotate" : "Drag anywhere to rotate in 3D")

    runningRef.current = false
    cancelAnimationFrame(rafRef.current)

    runningRef.current = true
    const animate = () => {
      if (!runningRef.current) return
      if (autoRotateRef.current) {
        angleRef.current += 0.007
      }
      renderWireframe()
      rafRef.current = requestAnimationFrame(animate)
    }
    renderWireframe()
    rafRef.current = requestAnimationFrame(animate)

    return () => {
      runningRef.current = false
      cancelAnimationFrame(rafRef.current)
      select(container).select("svg").remove()
    }
  }, [W, H])

  // Initial readout synchronization is not a learner attempt.
  useEffect(() => {
    const solid = solids[selectedIdxRef.current]
    onUpdateVarsRef.current('V', solid.V, { source: 'system' })
    onUpdateVarsRef.current('E', solid.E, { source: 'system' })
    onUpdateVarsRef.current('F', solid.F, { source: 'system' })
  }, [])

  // Repaint immediately when solid selection changes.
  useEffect(() => {
    renderWireframe()
  }, [selectedIdx])

  function renderWireframe() {
    const g = gRef.current
    const container = containerRef.current
    if (!g || !container) return

    const idx = selectedIdxRef.current
    const solid = solids[idx]
    const angle = angleRef.current
    const W = wRef.current
    const H = hRef.current
    const compact = W < 480 || H < 360
    const ultraCompact = W < 380 || H < 310
    const isDark = typeof document !== "undefined" && document.documentElement.classList.contains("dark")
    const pal = readScenePalette(container)
    const facePalette = isDark ? FACE_COLORS_DARK : FACE_COLORS_LIGHT

    const cx = compact ? Math.max(W * 0.6, 175) : W * 0.56
    const cy = H * 0.44
    const baseScale = Math.min(W * 0.52, H * 0.58) * 0.48
    const scale = idx === 0 ? baseScale * 1.05 : idx === 3 ? baseScale * 0.78 : idx === 4 ? baseScale * 0.72 : baseScale * 0.94

    const rotated = solid.vertices.map(v => {
      let r = rotateY(v, angle)
      r = rotateX(r, angleXRef.current)
      return r
    })

    const projected = rotated.map(v => project(v, cx, cy, scale))

    // Sort faces by depth (back-to-front)
    const sortedFaces = [...solid.faces]
      .filter(f => f.length >= 3)
      .map((face, i) => {
        let depthSum = 0
        for (const vi of face) depthSum += rotated[vi][2]
        return { face, depth: depthSum / face.length, idx: i }
      })
      .sort((a, b) => b.depth - a.depth)

    // Faces with subtle depth shading
    const faceSel = g.select(".faces-group").selectAll<SVGPolygonElement, typeof sortedFaces[0]>("polygon")
      .data(sortedFaces, d => `${d.idx}`)
    faceSel.exit().remove()
    faceSel.enter().append("polygon").merge(faceSel)
      .attr("points", d => d.face.map(vi => `${projected[vi][0]},${projected[vi][1]}`).join(" "))
      .attr("fill", d => facePalette[d.idx % facePalette.length])
      .attr("fill-opacity", d => {
        const depthNorm = Math.max(0, Math.min(1, (1.5 - d.depth) / 3))
        return isDark ? 0.24 + depthNorm * 0.24 : 0.45 + depthNorm * 0.28
      })
      .attr("stroke", isDark ? "rgba(148, 163, 184, 0.28)" : "rgba(100, 116, 139, 0.35)")
      .attr("stroke-width", 1)

    // Edges
    const edgeSel = g.select(".edges-group").selectAll<SVGLineElement, [number, number]>("line")
      .data(solid.edges)
    edgeSel.exit().remove()
    edgeSel.enter().append("line").merge(edgeSel)
      .attr("x1", d => projected[d[0]][0])
      .attr("y1", d => projected[d[0]][1])
      .attr("x2", d => projected[d[1]][0])
      .attr("y2", d => projected[d[1]][1])
      .attr("stroke", isDark ? "#cbd5e1" : pal.ink)
      .attr("stroke-opacity", isDark ? 0.85 : 0.9)
      .attr("stroke-width", isDark ? 2 : 2.2)
      .attr("stroke-linecap", "round")

    // Vertices
    const vertSel = g.select(".verts-group").selectAll<SVGCircleElement, [number, number]>("circle")
      .data(projected)
    vertSel.exit().remove()
    vertSel.enter().append("circle").merge(vertSel)
      .attr("cx", d => d[0])
      .attr("cy", d => d[1])
      .attr("r", ultraCompact ? 3.5 : 4.5)
      .attr("fill", isDark ? "#60a5fa" : "#2c55d4")
      .attr("stroke", pal.surface)
      .attr("stroke-width", 2)

    // Info
    g.select(".v-label").text(ultraCompact ? `V = ${solid.V}` : `V = ${solid.V}`)
    g.select(".e-label").text(ultraCompact ? `E = ${solid.E}` : `E = ${solid.E}`)
    g.select(".f-label").text(ultraCompact ? `F = ${solid.F}` : `F = ${solid.F}`)
    g.select(".euler-result").text(`${solid.V} - ${solid.E} + ${solid.F} = 2`)
    g.select(".shape-name").text(ultraCompact ? tinySolidName(solid.name) : compact ? shortSolidName(solid.name) : solid.name)
  }

  return (
    <div className={`${SCENE_STAGE_CLASS} flex flex-col`}>
      <div
        className="flex flex-wrap items-center gap-1.5 border-b border-[var(--studio-line)] bg-[var(--studio-surface-subtle)]/70 px-3 py-2.5 pr-44"
        role="group"
        aria-label="Choose a Platonic solid"
      >
        {solids.map((solid, i) => {
          const isSelected = i === selectedIdx
          return (
            <button
              key={solid.name}
              type="button"
              aria-label={`Select ${solid.name}`}
              aria-pressed={isSelected}
              onClick={() => handleSelectSolid(i)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault()
                  handleSelectSolid(i)
                }
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                isSelected
                  ? "bg-ocean text-white shadow-sm"
                  : "border border-[var(--studio-line)] bg-[var(--studio-control)] text-[var(--studio-muted)] hover:border-[var(--studio-border-strong)] hover:text-[var(--studio-ink)]"
              }`}
            >
              {solid.name}
            </button>
          )
        })}
      </div>
      <div ref={containerRef} className="min-h-0 flex-1" />
    </div>
  )
}
