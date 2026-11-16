import { cleanup, render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { afterEach, describe, expect, it } from "vitest"
import { Footer } from "./Footer"
import { CONTACT_REPLY_NOTE } from "../config/site"
import { SettingsProvider } from "../settings/SettingsContext"

afterEach(cleanup)

describe("Footer contact", () => {
  it("lists the two public mailboxes and the reply-volume note", () => {
    render(
      <SettingsProvider>
        <MemoryRouter>
          <Footer />
        </MemoryRouter>
      </SettingsProvider>,
    )

    expect(screen.getByRole("link", { name: "mail@sciencebo.uk" })).toHaveAttribute(
      "href",
      "mailto:mail@sciencebo.uk",
    )
    expect(screen.getByRole("link", { name: "llms@sciencebo.uk" })).toHaveAttribute(
      "href",
      "mailto:llms@sciencebo.uk",
    )
    expect(screen.getByText(CONTACT_REPLY_NOTE)).toBeInTheDocument()
    expect(screen.queryByText(/hi@alik\.asia/i)).not.toBeInTheDocument()

    const mailtoHrefs = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"))
      .filter((href): href is string => href?.startsWith("mailto:") ?? false)

    expect(mailtoHrefs).toEqual(["mailto:mail@sciencebo.uk", "mailto:llms@sciencebo.uk"])
  })
})
