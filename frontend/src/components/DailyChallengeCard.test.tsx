import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { DailyChallengeCard } from "./DailyChallengeCard"
import { getConceptCheck } from "../data/conceptChecks"
import { getDailyChallengeEquation } from "../data/learningPaths"
import { getStreakSnapshot, resetStudyStreakForTests } from "../lib/streak"

vi.mock("./math/AutoFitDeferredInlineMath", () => ({
  AutoFitDeferredInlineMath: ({ math }: { math: string }) => <span>{math}</span>,
}))
vi.mock("../lib/prefetchEquationExperience", () => ({ prefetchEquationExperience: vi.fn() }))

afterEach(() => {
  cleanup()
  resetStudyStreakForTests()
})

describe("DailyChallengeCard", () => {
  it("lets a learner answer today's challenge, earns streak XP, and opens the interactive lab", () => {
    const onOpen = vi.fn()
    const equation = getDailyChallengeEquation()
    const check = getConceptCheck(equation.id)!

    render(<DailyChallengeCard onOpenEquation={onOpen} />)
    expect(screen.getByRole("heading", { name: equation.title })).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: check.options[check.correctIndex] }))
    expect(screen.getByText(/Spot on/)).toBeInTheDocument()
    expect(screen.getByText("Solved today")).toBeInTheDocument()
    expect(getStreakSnapshot().dailyChallengeDoneToday).toBe(true)
    expect(getStreakSnapshot().totalXp).toBe(35)

    fireEvent.click(screen.getByRole("button", { name: /Test it in the lab/ }))
    expect(onOpen).toHaveBeenCalledWith(equation.id)
  })
})
