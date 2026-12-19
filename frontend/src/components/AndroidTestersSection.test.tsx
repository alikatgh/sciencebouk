import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { AndroidTestersSection } from "./AndroidTestersSection"

describe("AndroidTestersSection", () => {
  it("explains the 3-step Android beta flow, free Pro reward, and Google Play opt-in link", () => {
    render(<AndroidTestersSection />)
    expect(screen.getByRole("heading", { name: /Test ScienceBook on Android/i })).toBeInTheDocument()
    expect(screen.getByText(/1 year of ScienceBook Pro free when it launches/i)).toBeInTheDocument()
    expect(screen.getByText("Send your Google Play email")).toBeInTheDocument()
    expect(screen.getByText("Install directly from Google Play")).toBeInTheDocument()
    expect(screen.getByText("Try 2 labs & keep Pro free")).toBeInTheDocument()

    const optIn = screen.getByRole("link", { name: /Open Google Play opt-in/i })
    expect(optIn).toHaveAttribute("href", "https://play.google.com/apps/internaltest/4700828426110585094")
  })

  it("validates email input before opening the tester invite draft", () => {
    render(<AndroidTestersSection />)
    fireEvent.click(screen.getByRole("button", { name: /Claim Beta \+ Free Pro/i }))
    expect(screen.getByRole("status")).toHaveTextContent(/Enter the Gmail address/i)

    fireEvent.change(screen.getByLabelText(/Your Google Play email/i), { target: { value: "tester@gmail.com" } })
    fireEvent.click(screen.getByRole("button", { name: /Claim Beta \+ Free Pro/i }))
    expect(screen.getByRole("status")).toHaveTextContent(/Invite draft ready for tester@gmail.com/i)
  })
})
