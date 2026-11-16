import type { ReactElement } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, render, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { CONTACT_REPLY_NOTE } from "../config/site"
import { SettingsProvider } from "../settings/SettingsContext"
import HelpCenterPage from "./HelpCenterPage"
import PrivacyPage from "./PrivacyPage"

vi.mock("./TopNav", () => ({ TopNav: () => null }))
vi.mock("./Footer", () => ({ Footer: () => null }))
vi.mock("../data/equationManifest", async (importOriginal) => {
  const original = await importOriginal<typeof import("../data/equationManifest")>()
  return {
    ...original,
    useEquationManifest: () => ({ data: original.fallbackEquationManifest, isLoading: false }),
  }
})

function renderWithProviders(ui: ReactElement, path: string) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <SettingsProvider>
        <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
      </SettingsProvider>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {})
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("public contact surfaces", () => {
  it("shows both mailboxes and the reply note on the privacy page", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 404 } as unknown as Response)))

    renderWithProviders(
      <Routes>
        <Route path="/privacy" element={<PrivacyPage />} />
      </Routes>,
      "/privacy",
    )

    expect(await screen.findByText("Live document unavailable in this build")).toBeInTheDocument()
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
  })

  it("shows both mailboxes and the reply note on the help page", async () => {
    renderWithProviders(<HelpCenterPage />, "/help")

    expect((await screen.findAllByRole("link", { name: "mail@sciencebo.uk" })).length).toBeGreaterThan(0)
    expect(screen.getAllByRole("link", { name: "llms@sciencebo.uk" }).length).toBeGreaterThan(0)
    expect(screen.getAllByText(CONTACT_REPLY_NOTE).length).toBeGreaterThan(0)
    expect(screen.queryByText(/hi@alik\.asia/i)).not.toBeInTheDocument()
  })

  it("puts a prefilled report-an-error mailto on every PageFrame info page", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 404 } as unknown as Response)))

    renderWithProviders(
      <Routes>
        <Route path="/privacy" element={<PrivacyPage />} />
      </Routes>,
      "/privacy",
    )

    const report = await screen.findByRole("link", { name: /report an error/i })
    const href = report.getAttribute("href") ?? ""
    const url = new URL(href)

    expect(url.protocol).toBe("mailto:")
    expect(url.pathname).toBe("mail@sciencebo.uk")
    expect(decodeURIComponent(url.searchParams.get("subject") ?? "")).toContain(
      "https://sciencebo.uk/privacy",
    )
    expect(report.textContent ?? "").not.toMatch(/quick(ly)?|fix(ed)? (soon|fast)/i)
  })
})
