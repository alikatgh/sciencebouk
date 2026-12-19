import type { ReactElement } from "react"
import { useEffect, useMemo, useState } from "react"
import { VAR_COLORS, type Variable } from "../teaching/types"

const BESPOKE_LAB_IDS = new Set([22, 26, 34, 37, 38, 51, 70])

export function hasSubjectVisualLab(equationId: number): boolean {
  return BESPOKE_LAB_IDS.has(equationId)
}

interface SubjectVisualLabProps {
  equationId: number
  variables: Variable[]
  vars: Record<string, number>
}

/**
 * Tactile domain-specific interactive simulations for flagship subject equations.
 * Every draggable visual element only binds `data-drag-variable` when the input
 * is editable (non-constant), keeping interaction contracts strict.
 */
export function SubjectVisualLab({ equationId, variables, vars }: SubjectVisualLabProps): ReactElement | null {
  const editable = useMemo(
    () => new Set(variables.filter((v) => !v.constant).map((v) => v.name)),
    [variables],
  )
  const drag = (name: string): string | undefined => (editable.has(name) ? name : undefined)

  switch (equationId) {
    case 22:
      return <GradientDescentLab vars={vars} drag={drag} />
    case 26:
      return <IdealGasLab vars={vars} drag={drag} />
    case 34:
      return <NewtonSecondLawLab vars={vars} drag={drag} />
    case 37:
      return <OhmsLawLab vars={vars} drag={drag} />
    case 38:
      return <SnellsLawLab vars={vars} drag={drag} />
    case 51:
      return <CompoundInterestLab vars={vars} drag={drag} />
    case 70:
      return <KeplerOrbitLab vars={vars} drag={drag} />
    default:
      return null
  }
}

type DragFn = (name: string) => string | undefined

/** Shared rAF phase hook (safe under reduced motion & tests). */
function useAnimationPhase(active: boolean, speed: number): number {
  const [phase, setPhase] = useState(0)
  useEffect(() => {
    if (!active || speed <= 0) return
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      setPhase((p) => (p + dt * speed) % 1000)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active, speed])
  return phase
}

/** Eq 37: Ohm's Law (V = I * R) — live electric circuit with flowing electrons and glowing resistor. */
function OhmsLawLab({ vars, drag }: { vars: Record<string, number>; drag: DragFn }): ReactElement {
  const I = vars.I ?? 2
  const R = vars.R ?? 10
  const V = I * R
  const power = I * I * R
  const phase = useAnimationPhase(I > 0.05, 0.28 + I * 0.14)

  // Perimeter path coordinates for electron dots around the circuit loop
  const loopPoint = (t: number): [number, number] => {
    const u = ((t % 1) + 1) % 1
    // Loop rectangle: (90,65) -> (470,65) -> (470,215) -> (90,215)
    if (u < 0.36) return [90 + (u / 0.36) * 380, 65]
    if (u < 0.5) return [470, 65 + ((u - 0.36) / 0.14) * 150]
    if (u < 0.86) return [470 - ((u - 0.5) / 0.36) * 380, 215]
    return [90, 215 - ((u - 0.86) / 0.14) * 150]
  }

  const dots = Array.from({ length: 14 }, (_, idx) => loopPoint(idx / 14 + phase))
  const heatRatio = Math.min(1, power / 1500)
  const resistorGlow = `rgba(245, 158, 11, ${0.12 + heatRatio * 0.55})`

  return (
    <div className="flex h-full w-full items-center justify-center px-3 py-1">
      <svg
        viewBox="0 0 560 280"
        className="h-full max-h-[340px] w-full"
        role="img"
        aria-label={`Interactive Ohm's law circuit: current ${I.toFixed(1)} A, resistance ${R.toFixed(0)} ohms, voltage ${V.toFixed(1)} volts`}
      >
        {/* Circuit wire loop */}
        <rect
          x="90"
          y="65"
          width="380"
          height="150"
          rx="18"
          fill="none"
          stroke="var(--scene-hair)"
          strokeWidth="6"
        />

        {/* Animated electron charge carriers */}
        <g data-drag-variable={drag("I")} aria-label="Drag current flow in the circuit">
          {dots.map(([x, y], idx) => (
            <circle
              key={idx}
              cx={x}
              cy={y}
              r={I > 0.05 ? 4.2 : 3}
              fill={VAR_COLORS.primary}
              opacity={I > 0.05 ? 0.92 : 0.35}
            />
          ))}
        </g>

        {/* Battery / voltage source on left */}
        <g data-drag-variable={drag("I")} aria-label="Voltage source controlled by current">
          <rect x="44" y="102" width="92" height="76" rx="14" fill="var(--scene-surface-subtle)" stroke="var(--scene-hair)" strokeWidth="1.5" />
          <line x1="76" y1="128" x2="104" y2="128" stroke={VAR_COLORS.result} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="83" y1="142" x2="97" y2="142" stroke="var(--scene-muted)" strokeWidth="2.5" strokeLinecap="round" />
          <text x="90" y="167" textAnchor="middle" fontSize="13" fontWeight="700" fill={VAR_COLORS.result}>
            {V.toFixed(1)} V
          </text>
          <text x="90" y="119" textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--scene-muted)">
            SOURCE
          </text>
        </g>

        {/* Resistor zig-zag on top wire */}
        <g data-drag-variable={drag("R")} aria-label="Drag resistor to change resistance">
          <rect x="206" y="34" width="148" height="62" rx="14" fill={resistorGlow} stroke={VAR_COLORS.secondary} strokeWidth="1.5" />
          <path
            d="M216 65 L230 65 L238 49 L252 81 L266 49 L280 81 L294 49 L308 81 L322 49 L330 65 L344 65"
            fill="none"
            stroke={VAR_COLORS.secondary}
            strokeWidth="3.2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <text x="280" y="25" textAnchor="middle" fontSize="12" fontWeight="700" fill={VAR_COLORS.secondary}>
            Resistor R = {R.toFixed(0)} Ω
          </text>
        </g>

        {/* Ammeter on bottom wire */}
        <g data-drag-variable={drag("I")} aria-label="Ammeter reading current">
          <circle cx="280" cy="215" r="28" fill="var(--scene-surface)" stroke={VAR_COLORS.primary} strokeWidth="2.5" />
          <text x="280" y="212" textAnchor="middle" fontSize="11" fontWeight="700" fill={VAR_COLORS.primary}>
            {I.toFixed(1)} A
          </text>
          <text x="280" y="226" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--scene-muted)">
            CURRENT
          </text>
        </g>

        {/* Power dissipation badge on right */}
        <g>
          <rect x="424" y="110" width="102" height="60" rx="12" fill="var(--scene-surface-subtle)" stroke="var(--scene-hair)" strokeWidth="1.25" />
          <text x="475" y="133" textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--scene-muted)">
            HEAT POWER
          </text>
          <text x="475" y="154" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--scene-ink)">
            {power >= 1000 ? `${(power / 1000).toFixed(2)} kW` : `${power.toFixed(0)} W`}
          </text>
        </g>
      </svg>
    </div>
  )
}

/** Eq 38: Snell's Law — interactive laser refraction optics bench with total internal reflection. */
function SnellsLawLab({ vars, drag }: { vars: Record<string, number>; drag: DragFn }): ReactElement {
  const theta1 = vars.theta1 ?? 30
  const n1 = vars.n1 ?? 1.0
  const n2 = vars.n2 ?? 1.5
  const rad1 = (theta1 * Math.PI) / 180
  const sin2 = (n1 * Math.sin(rad1)) / n2
  const tir = sin2 > 1
  const rad2 = tir ? rad1 : Math.asin(Math.max(-1, Math.min(1, sin2)))
  const theta2 = (rad2 * 180) / Math.PI

  const cx = 280
  const cy = 140
  const rayLen = 115
  const x1 = cx - Math.sin(rad1) * rayLen
  const y1 = cy - Math.cos(rad1) * rayLen
  const x2 = cx + Math.sin(rad2) * rayLen
  const y2 = tir ? cy - Math.cos(rad2) * rayLen : cy + Math.cos(rad2) * rayLen

  const topAlpha = Math.min(0.28, 0.04 + (n1 - 1) * 0.14)
  const botAlpha = Math.min(0.36, 0.06 + (n2 - 1) * 0.18)

  return (
    <div className="flex h-full w-full items-center justify-center px-3 py-1">
      <svg
        viewBox="0 0 560 280"
        className="h-full max-h-[340px] w-full"
        role="img"
        aria-label={
          tir
            ? `Snell's law optics bench showing total internal reflection at ${theta1.toFixed(0)} degrees`
            : `Snell's law optics bench: incident ${theta1.toFixed(0)} degrees, refracted ${theta2.toFixed(1)} degrees`
        }
      >
        {/* Top medium (n1) */}
        <rect
          data-drag-variable={drag("n1")}
          aria-label="Top optical medium refractive index n1"
          x="36"
          y="16"
          width="488"
          height="124"
          rx="14"
          fill="#3b82f6"
          fillOpacity={topAlpha}
          stroke="var(--scene-hair)"
          strokeWidth="1"
        />
        {/* Bottom medium (n2) */}
        <rect
          data-drag-variable={drag("n2")}
          aria-label="Bottom optical medium refractive index n2"
          x="36"
          y="140"
          width="488"
          height="124"
          rx="14"
          fill="#10b981"
          fillOpacity={botAlpha}
          stroke="var(--scene-hair)"
          strokeWidth="1"
        />

        {/* Interface + Normal */}
        <line x1="36" y1={cy} x2="524" y2={cy} stroke="var(--scene-ink)" strokeOpacity="0.45" strokeWidth="1.8" />
        <line x1={cx} y1="22" x2={cx} y2="258" stroke="var(--scene-muted)" strokeDasharray="5 5" strokeWidth="1.4" />

        {/* Incident laser ray */}
        <g data-drag-variable={drag("theta1")} aria-label="Drag incident laser angle theta1">
          <line x1={x1} y1={y1} x2={cx} y2={cy} stroke="transparent" strokeWidth="22" />
          <line x1={x1} y1={y1} x2={cx} y2={cy} stroke={VAR_COLORS.primary} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx={x1} cy={y1} r="7" fill={VAR_COLORS.primary} stroke="var(--scene-surface)" strokeWidth="2.5" />
        </g>

        {/* Refracted or reflected ray */}
        <line
          x1={cx}
          y1={cy}
          x2={x2}
          y2={y2}
          stroke={tir ? "#ef4444" : VAR_COLORS.tertiary}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="4.5" fill="var(--scene-ink)" />

        {/* Labels */}
        <text x="54" y="42" fontSize="12" fontWeight="700" fill="var(--scene-ink)">
          Medium 1 · n₁ = {n1.toFixed(2)}
        </text>
        <text x="54" y="246" fontSize="12" fontWeight="700" fill="var(--scene-ink)">
          Medium 2 · n₂ = {n2.toFixed(2)}
        </text>
        <text x="506" y="42" textAnchor="end" fontSize="12" fontWeight="700" fill={VAR_COLORS.primary}>
          θ₁ = {theta1.toFixed(1)}°
        </text>
        <text x="506" y="246" textAnchor="end" fontSize="12" fontWeight="700" fill={tir ? "#ef4444" : VAR_COLORS.tertiary}>
          {tir ? "Total Internal Reflection!" : `θ₂ = ${theta2.toFixed(1)}°`}
        </text>
      </svg>
    </div>
  )
}

/** Eq 26: Ideal Gas Law (PV = nRT) — bouncing gas molecules inside a draggable piston cylinder. */
function IdealGasLab({ vars, drag }: { vars: Record<string, number>; drag: DragFn }): ReactElement {
  const n = vars.n ?? 1
  const T = vars.T ?? 300
  const V = vars.V ?? 22.4
  const P = (n * 0.082057 * T) / V
  const phase = useAnimationPhase(true, 0.7 + (T / 1000) * 2.2)

  // Cylinder geometry: volume V (1..50 L) maps chamber height
  const chamberTopMin = 42
  const chamberBottom = 242
  const chamberFrac = Math.max(0.18, Math.min(1, V / 50))
  const pistonY = chamberBottom - chamberFrac * (chamberBottom - chamberTopMin)
  const particleCount = Math.max(6, Math.min(34, Math.round(6 + n * 2.8)))
  const tempNorm = Math.max(0, Math.min(1, (T - 100) / 900))
  const particleColor = tempNorm > 0.6 ? "#ef4444" : tempNorm > 0.3 ? "#f59e0b" : "#3b82f6"

  const particles = Array.from({ length: particleCount }, (_, i) => {
    const sx = (i * 1.618 + 0.17) % 1
    const sy = (i * 2.314 + 0.43) % 1
    const vx = ((i % 5) - 2) * 0.45 + 0.35
    const vy = (((i * 3) % 5) - 2) * 0.45 - 0.3
    const px = Math.abs(((sx + phase * vx) % 2 + 2) % 2 - 1)
    const py = Math.abs(((sy + phase * vy) % 2 + 2) % 2 - 1)
    return {
      x: 112 + px * 216,
      y: pistonY + 12 + py * Math.max(12, chamberBottom - pistonY - 24),
    }
  })

  const gaugeAngle = -120 + Math.min(1, P / 12) * 240
  const rad = ((gaugeAngle - 90) * Math.PI) / 180

  return (
    <div className="flex h-full w-full items-center justify-center px-3 py-1">
      <svg
        viewBox="0 0 560 280"
        className="h-full max-h-[340px] w-full"
        role="img"
        aria-label={`Ideal gas piston chamber: ${n.toFixed(1)} moles at ${T.toFixed(0)} K in ${V.toFixed(1)} L producing ${P.toFixed(2)} atm`}
      >
        {/* Cylinder walls */}
        <rect
          x="100"
          y="34"
          width="240"
          height="214"
          rx="12"
          fill="var(--scene-surface-subtle)"
          stroke="var(--scene-hair)"
          strokeWidth="2.5"
        />

        {/* Heated gas chamber */}
        <g data-drag-variable={drag("T")} aria-label="Gas molecules: drag to change temperature">
          <rect
            x="102"
            y={pistonY}
            width="236"
            height={Math.max(8, chamberBottom - pistonY)}
            fill={particleColor}
            fillOpacity={0.08 + tempNorm * 0.1}
          />
          {particles.map((pt, idx) => (
            <circle key={idx} cx={pt.x} cy={pt.y} r="4" fill={particleColor} opacity="0.88" />
          ))}
        </g>

        {/* Movable Piston */}
        <g data-drag-variable={drag("V")} data-drag-axis="y" aria-label="Drag piston vertically to change volume">
          <rect x="210" y="14" width="20" height={Math.max(10, pistonY - 14)} fill="var(--scene-hair)" rx="4" />
          <rect
            x="102"
            y={pistonY - 12}
            width="236"
            height="14"
            rx="4"
            fill="var(--studio-accent)"
            stroke="var(--scene-surface)"
            strokeWidth="1.5"
          />
          <text x="220" y={Math.max(26, pistonY - 18)} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--scene-ink)">
            V = {V.toFixed(1)} L
          </text>
        </g>

        {/* Pressure dial on right */}
        <g>
          <circle cx="445" cy="126" r="56" fill="var(--scene-surface-subtle)" stroke="var(--scene-hair)" strokeWidth="2" />
          <path d="M402 154 A50 50 0 1 1 488 154" fill="none" stroke="var(--scene-hair)" strokeWidth="5" strokeLinecap="round" />
          <line
            x1="445"
            y1="126"
            x2={445 + Math.cos(rad) * 40}
            y2={126 + Math.sin(rad) * 40}
            stroke={VAR_COLORS.result}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="445" cy="126" r="5" fill="var(--scene-ink)" />
          <text x="445" y="168" textAnchor="middle" fontSize="14" fontWeight="800" fill={VAR_COLORS.result}>
            {P.toFixed(2)} atm
          </text>
          <text x="445" y="210" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--scene-muted)">
            n = {n.toFixed(1)} mol · T = {T.toFixed(0)} K
          </text>
        </g>
      </svg>
    </div>
  )
}

/** Eq 34: Newton's Second Law (F = m * a) — accelerating mass block with force vector arrow. */
function NewtonSecondLawLab({ vars, drag }: { vars: Record<string, number>; drag: DragFn }): ReactElement {
  const m = vars.m ?? 10
  const a = vars.a ?? 2
  const F = m * a
  const phase = useAnimationPhase(a > 0.1, 0.35 + a * 0.1)

  const blockSize = 44 + Math.sqrt(m / 100) * 58
  const blockX = 110 + (a > 0.1 ? ((phase * 0.5) % 1) * 16 : 0)
  const blockY = 200 - blockSize
  const arrowLen = Math.min(220, 24 + (F / 2000) * 196)
  const arrowStartX = blockX + blockSize + 8
  const arrowY = blockY + blockSize / 2

  return (
    <div className="flex h-full w-full items-center justify-center px-3 py-1">
      <svg
        viewBox="0 0 560 280"
        className="h-full max-h-[340px] w-full"
        role="img"
        aria-label={`Newton's second law track: mass ${m.toFixed(1)} kg accelerating at ${a.toFixed(1)} m/s² with force ${F.toFixed(1)} N`}
      >
        {/* Track surface */}
        <line x1="36" y1="202" x2="524" y2="202" stroke="var(--scene-hair)" strokeWidth="3" strokeLinecap="round" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const tx = 56 + ((i * 78 - phase * 120) % 468 + 468) % 468
          return <line key={i} x1={tx} y1="204" x2={tx - 10} y2="216" stroke="var(--scene-hair)" strokeWidth="1.5" />
        })}

        {/* Motion streaks behind block */}
        {a > 0.5 && [0, 1, 2].map((i) => (
          <line
            key={i}
            x1={blockX - 14 - i * 16}
            y1={blockY + 14 + i * (blockSize * 0.28)}
            x2={blockX - 42 - i * 18 - a * 1.4}
            y2={blockY + 14 + i * (blockSize * 0.28)}
            stroke={VAR_COLORS.secondary}
            strokeOpacity={0.55 - i * 0.14}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        ))}

        {/* Mass block */}
        <g data-drag-variable={drag("m")} aria-label="Drag mass block to change mass m">
          <rect
            x={blockX}
            y={blockY}
            width={blockSize}
            height={blockSize}
            rx="12"
            fill={VAR_COLORS.primary}
            fillOpacity="0.18"
            stroke={VAR_COLORS.primary}
            strokeWidth="2.5"
          />
          <text x={blockX + blockSize / 2} y={blockY + blockSize / 2 + 5} textAnchor="middle" fontSize="14" fontWeight="800" fill="var(--scene-ink)">
            {m.toFixed(1)} kg
          </text>
        </g>

        {/* Force / Acceleration vector arrow */}
        <g data-drag-variable={drag("a")} aria-label="Drag force arrow to change acceleration a">
          <line
            x1={arrowStartX}
            y1={arrowY}
            x2={arrowStartX + arrowLen}
            y2={arrowY}
            stroke={VAR_COLORS.result}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <polygon
            points={`${arrowStartX + arrowLen + 14},${arrowY} ${arrowStartX + arrowLen - 2},${arrowY - 9} ${arrowStartX + arrowLen - 2},${arrowY + 9}`}
            fill={VAR_COLORS.result}
          />
          <text x={arrowStartX + arrowLen / 2} y={arrowY - 14} textAnchor="middle" fontSize="13" fontWeight="800" fill={VAR_COLORS.result}>
            F = {F.toFixed(1)} N
          </text>
          <text x={arrowStartX + arrowLen / 2} y={arrowY + 24} textAnchor="middle" fontSize="12" fontWeight="600" fill={VAR_COLORS.secondary}>
            a = {a.toFixed(1)} m/s²
          </text>
        </g>
      </svg>
    </div>
  )
}

/** Eq 22: Gradient Descent — 2D loss bowl J(θ)=θ² showing convergence vs overshoot/divergence. */
function GradientDescentLab({ vars, drag }: { vars: Record<string, number>; drag: DragFn }): ReactElement {
  const alpha = vars.alpha ?? 0.1
  const theta0 = vars.theta ?? 4

  const mapX = (t: number) => 280 + Math.max(-5.5, Math.min(5.5, t)) * 42
  const mapY = (loss: number) => 232 - Math.min(26, loss) * 7.6

  const curvePath = Array.from({ length: 81 }, (_, i) => {
    const t = -5 + (i / 80) * 10
    return `${i === 0 ? "M" : "L"}${mapX(t).toFixed(1)},${mapY(t * t).toFixed(1)}`
  }).join(" ")

  const steps: number[] = [theta0]
  let cur = theta0
  for (let i = 0; i < 8; i += 1) {
    cur = cur * (1 - 2 * alpha)
    steps.push(cur)
    if (Math.abs(cur) > 8) break
  }

  const regime =
    alpha > 1 ? "Diverging (α too large!)" : alpha > 0.5 ? "Oscillating across minimum" : alpha < 0.05 ? "Slow steady crawl" : "Smooth convergence"

  return (
    <div className="flex h-full w-full items-center justify-center px-3 py-1">
      <svg
        viewBox="0 0 560 280"
        className="h-full max-h-[340px] w-full"
        role="img"
        aria-label={`Gradient descent trajectory starting at theta ${theta0.toFixed(2)} with learning rate ${alpha.toFixed(3)}: ${regime}`}
      >
        {/* Axes */}
        <line x1="48" y1="232" x2="512" y2="232" stroke="var(--scene-hair)" strokeWidth="1.5" />
        <line x1="280" y1="26" x2="280" y2="238" stroke="var(--scene-grid)" strokeDasharray="4 4" />

        {/* Loss parabola J(θ) = θ² */}
        <path d={curvePath} fill="none" stroke="var(--scene-ink)" strokeOpacity="0.65" strokeWidth="2.5" />

        {/* Descent hops */}
        <g data-drag-variable={drag("alpha")} aria-label="Drag learning rate alpha to adjust step size">
          {steps.slice(0, -1).map((t, idx) => {
            const next = steps[idx + 1]
            return (
              <line
                key={idx}
                x1={mapX(t)}
                y1={mapY(t * t)}
                x2={mapX(next)}
                y2={mapY(next * next)}
                stroke={alpha > 1 ? "#ef4444" : VAR_COLORS.secondary}
                strokeWidth="2.2"
                strokeDasharray="4 3"
              />
            )
          })}
          {steps.slice(1).map((t, idx) => (
            <circle
              key={idx}
              cx={mapX(t)}
              cy={mapY(t * t)}
              r="4.5"
              fill={alpha > 1 ? "#ef4444" : VAR_COLORS.secondary}
              opacity={Math.max(0.35, 0.95 - idx * 0.09)}
            />
          ))}
        </g>

        {/* Starting point θ */}
        <g data-drag-variable={drag("theta")} aria-label="Drag starting parameter theta">
          <circle cx={mapX(theta0)} cy={mapY(theta0 * theta0)} r="18" fill="transparent" />
          <circle
            cx={mapX(theta0)}
            cy={mapY(theta0 * theta0)}
            r="7.5"
            fill={VAR_COLORS.primary}
            stroke="var(--scene-surface)"
            strokeWidth="2.5"
          />
        </g>

        <text x="280" y="256" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--scene-muted)">
          Minimum at θ = 0 · Step 1 → θ′ = {steps[1]?.toFixed(2) ?? "—"}
        </text>
        <text
          x="280"
          y="26"
          textAnchor="middle"
          fontSize="12.5"
          fontWeight="700"
          fill={alpha > 1 ? "#ef4444" : VAR_COLORS.tertiary}
        >
          {regime}
        </text>
      </svg>
    </div>
  )
}

/** Eq 51: Compound Interest — compound vs simple interest growth comparison over t years. */
function CompoundInterestLab({ vars, drag }: { vars: Record<string, number>; drag: DragFn }): ReactElement {
  const P = vars.P ?? 1000
  const r = vars.r ?? 0.05
  const t = Math.max(1, Math.round(vars.t ?? 10))
  const finalCompound = P * Math.pow(1 + r, t)
  const finalSimple = P * (1 + r * t)
  const bonus = finalCompound - finalSimple
  const maxVal = Math.max(finalCompound * 1.1, P * 1.2)

  const xOf = (yr: number) => 66 + (yr / t) * 432
  const yOf = (val: number) => 224 - (val / maxVal) * 176

  const compoundPath = Array.from({ length: t + 1 }, (_, yr) => `${yr === 0 ? "M" : "L"}${xOf(yr).toFixed(1)},${yOf(P * Math.pow(1 + r, yr)).toFixed(1)}`).join(" ")
  const simplePath = `M${xOf(0).toFixed(1)},${yOf(P).toFixed(1)} L${xOf(t).toFixed(1)},${yOf(finalSimple).toFixed(1)}`
  const areaPath = `${compoundPath} L${xOf(t).toFixed(1)},${yOf(finalSimple).toFixed(1)} L${xOf(0).toFixed(1)},${yOf(P).toFixed(1)} Z`

  return (
    <div className="flex h-full w-full items-center justify-center px-3 py-1">
      <svg
        viewBox="0 0 560 280"
        className="h-full max-h-[340px] w-full"
        role="img"
        aria-label={`Compound interest growth: $${P.toFixed(0)} at ${(r * 100).toFixed(1)}% for ${t} years reaches $${finalCompound.toFixed(0)}`}
      >
        <line x1="66" y1="224" x2="508" y2="224" stroke="var(--scene-hair)" strokeWidth="1.5" />
        <line x1="66" y1="36" x2="66" y2="224" stroke="var(--scene-hair)" strokeWidth="1.5" />

        {/* Principal baseline */}
        <line x1="66" y1={yOf(P)} x2="498" y2={yOf(P)} stroke="var(--scene-grid)" strokeDasharray="4 4" />

        {/* Compounding snowball bonus shaded region */}
        <path data-drag-variable={drag("r")} aria-label="Drag interest rate r" d={areaPath} fill={VAR_COLORS.tertiary} fillOpacity="0.18" />

        {/* Simple interest line */}
        <path d={simplePath} fill="none" stroke="var(--scene-muted)" strokeWidth="2" strokeDasharray="6 4" />

        {/* Compound growth curve */}
        <path data-drag-variable={drag("t")} aria-label="Drag time horizon t" d={compoundPath} fill="none" stroke={VAR_COLORS.primary} strokeWidth="3.5" strokeLinecap="round" />

        <circle cx={xOf(t)} cy={yOf(finalCompound)} r="6.5" fill={VAR_COLORS.primary} stroke="var(--scene-surface)" strokeWidth="2.5" />

        <text x="80" y="34" fontSize="12" fontWeight="700" fill={VAR_COLORS.primary}>
          Compound: ${Math.round(finalCompound).toLocaleString()}
        </text>
        <text x="274" y="34" fontSize="12" fontWeight="600" fill="var(--scene-muted)">
          Simple: ${Math.round(finalSimple).toLocaleString()}
        </text>
        <text x="500" y="34" textAnchor="end" fontSize="12" fontWeight="700" fill={VAR_COLORS.tertiary}>
          +${Math.round(bonus).toLocaleString()} snowball
        </text>
        <text x="282" y="252" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--scene-muted)">
          Year 0 → Year {t} · {(r * 100).toFixed(1)}% annual rate
        </text>
      </svg>
    </div>
  )
}

/** Eq 70: Kepler's Third Law (T² = a³/M) — animated orbital system scaled by radius a and star mass M. */
function KeplerOrbitLab({ vars, drag }: { vars: Record<string, number>; drag: DragFn }): ReactElement {
  const a = vars.a ?? 1
  const M = vars.M ?? 1
  const T = Math.sqrt(Math.pow(a, 3) / M)
  const omega = Math.min(4, Math.max(0.12, 1.4 / Math.max(0.25, T)))
  const phase = useAnimationPhase(true, omega)

  const cx = 280
  const cy = 140
  const orbitR = 26 + Math.min(1, Math.log10(1 + a) / Math.log10(41)) * 96
  const earthR = 26 + (Math.log10(2) / Math.log10(41)) * 96
  const starR = 10 + Math.min(18, Math.pow(M, 0.35) * 8)

  const px = cx + Math.cos(phase) * orbitR
  const py = cy + Math.sin(phase) * orbitR

  return (
    <div className="flex h-full w-full items-center justify-center px-3 py-1">
      <svg
        viewBox="0 0 560 280"
        className="h-full max-h-[340px] w-full"
        role="img"
        aria-label={`Kepler orbital diagram: semi-major axis ${a.toFixed(1)} AU around ${M.toFixed(1)} solar mass star, period ${T.toFixed(2)} years`}
      >
        {/* Earth reference orbit (1 AU) */}
        <circle cx={cx} cy={cy} r={earthR} fill="none" stroke="var(--scene-grid)" strokeDasharray="3 4" strokeWidth="1.25" />

        {/* Active planet orbit */}
        <circle
          data-drag-variable={drag("a")}
          aria-label="Drag orbit ring to change semi-major axis a"
          cx={cx}
          cy={cy}
          r={orbitR}
          fill="none"
          stroke={VAR_COLORS.primary}
          strokeOpacity="0.6"
          strokeWidth="2.2"
        />

        {/* Radius line */}
        <line x1={cx} y1={cy} x2={px} y2={py} stroke="var(--scene-hair)" strokeDasharray="4 4" />

        {/* Central Star */}
        <g data-drag-variable={drag("M")} aria-label="Drag star to change stellar mass M">
          <circle cx={cx} cy={cy} r={starR + 8} fill="#f59e0b" fillOpacity="0.18" />
          <circle cx={cx} cy={cy} r={starR} fill="#f59e0b" stroke="var(--scene-surface)" strokeWidth="2" />
        </g>

        {/* Orbiting planet */}
        <circle cx={px} cy={py} r="7" fill={VAR_COLORS.primary} stroke="var(--scene-surface)" strokeWidth="2" />

        <text x="40" y="38" fontSize="12" fontWeight="700" fill="var(--scene-ink)">
          Orbit radius a = {a.toFixed(1)} AU
        </text>
        <text x="40" y="58" fontSize="12" fontWeight="600" fill={VAR_COLORS.secondary}>
          Star mass M = {M.toFixed(1)} M☉
        </text>
        <text x="520" y="38" textAnchor="end" fontSize="13" fontWeight="800" fill={VAR_COLORS.result}>
          Period T = {T >= 100 ? T.toFixed(0) : T.toFixed(2)} Earth yr
        </text>
        <text x="520" y="58" textAnchor="end" fontSize="11" fill="var(--scene-muted)">
          Dashed ring = Earth (1 AU, 1 yr)
        </text>
      </svg>
    </div>
  )
}
