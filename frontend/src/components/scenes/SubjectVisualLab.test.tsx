import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import { SubjectVisualLab, hasSubjectVisualLab } from "./SubjectVisualLab"
import type { Variable } from "../teaching/types"

const makeVar = (name: string, value: number, constant = false): Variable => ({
  name,
  symbol: name,
  latex: name,
  value,
  min: 0,
  max: 100,
  step: 1,
  color: "#3b82f6",
  constant,
})

describe("SubjectVisualLab", () => {
  it("supports all 7 flagship subject labs and returns false for unmapped ids", () => {
    for (const id of [22, 26, 34, 37, 38, 51, 70]) {
      expect(hasSubjectVisualLab(id)).toBe(true)
    }
    expect(hasSubjectVisualLab(9999)).toBe(false)
  })

  it("renders Ohm's law circuit with editable drag targets and omits drag targets for constants", () => {
    const { container, rerender } = render(
      <SubjectVisualLab
        equationId={37}
        variables={[makeVar("I", 3), makeVar("R", 12)]}
        vars={{ I: 3, R: 12 }}
      />,
    )
    expect(screen.getByRole("img", { name: /Ohm's law circuit/i })).toBeInTheDocument()
    expect(container.querySelector('[data-drag-variable="I"]')).not.toBeNull()
    expect(container.querySelector('[data-drag-variable="R"]')).not.toBeNull()

    rerender(
      <SubjectVisualLab
        equationId={37}
        variables={[makeVar("I", 3, true), makeVar("R", 12, true)]}
        vars={{ I: 3, R: 12 }}
      />,
    )
    expect(container.querySelector("[data-drag-variable]")).toBeNull()
  })

  it("detects total internal reflection in Snell's law optics lab", () => {
    render(
      <SubjectVisualLab
        equationId={38}
        variables={[makeVar("theta1", 60), makeVar("n1", 1.5), makeVar("n2", 1.0)]}
        vars={{ theta1: 60, n1: 1.5, n2: 1.0 }}
      />,
    )
    expect(screen.getByText(/Total Internal Reflection/i)).toBeInTheDocument()
  })

  it("renders remaining bespoke labs without errors", () => {
    const samples: Array<{ id: number; vars: Record<string, number> }> = [
      { id: 22, vars: { alpha: 0.15, theta: 4 } },
      { id: 26, vars: { n: 2, T: 350, V: 20 } },
      { id: 34, vars: { m: 12, a: 4 } },
      { id: 51, vars: { P: 1000, r: 0.08, t: 20 } },
      { id: 70, vars: { a: 5.2, M: 1 } },
    ]
    for (const { id, vars } of samples) {
      const { unmount } = render(
        <SubjectVisualLab
          equationId={id}
          variables={Object.entries(vars).map(([k, v]) => makeVar(k, v))}
          vars={vars}
        />,
      )
      expect(screen.getByRole("img")).toBeInTheDocument()
      unmount()
    }
  })
})
