import { describe, expect, it } from "vitest"
import { CONTACT_EMAILS } from "./config/site"
import { fallbackEquationManifest } from "./data/equationManifest"

const sourceFiles = import.meta.glob(
  [
    "./main.tsx",
    "./api/client.ts",
    "./auth/AuthContext.tsx",
    "./auth/AuthPage.tsx",
    "./auth/tokenStorage.ts",
    "./components/AboutPage.tsx",
    "./components/BlogPage.tsx",
    "./components/ChangelogPage.tsx",
    "./components/ContactEmails.tsx",
    "./components/Footer.tsx",
    "./components/HelpCenterPage.tsx",
    "./components/LegalDocumentPage.tsx",
    "./components/PageFrame.tsx",
    "./components/ReportIssueButton.tsx",
  ],
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>

function readSource(relativePath: string): string {
  return sourceFiles[relativePath] ?? ""
}

describe("no-removals baseline", () => {
  it("keeps the equation route and all 81 live lesson ids", () => {
    expect(fallbackEquationManifest).toHaveLength(81)
    expect(fallbackEquationManifest.map((equation) => equation.id)).toEqual(
      Array.from({ length: 81 }, (_value, index) => index + 1),
    )
    expect(readSource("./main.tsx")).toContain('<Route path="/equation/:id"')
  })

  it("keeps every public and account route", () => {
    const main = readSource("./main.tsx")

    for (const path of [
      "/",
      "/pro",
      "/pro/success",
      "/pro/cancel",
      "/dashboard",
      "/profile",
      "/settings",
      "/about",
      "/help",
      "/privacy",
      "/terms",
      "/changelog",
      "/blog",
      "/blog/:slug",
      "/login",
      "/signup",
    ]) {
      expect(main).toContain(`<Route path="${path}"`)
    }
  })

  it("keeps the Google sign-in hook and auth API call", () => {
    const authPage = readSource("./auth/AuthPage.tsx")

    expect(authPage).toContain("https://accounts.google.com/gsi/client")
    expect(authPage).toContain("VITE_GOOGLE_CLIENT_ID")
    expect(authPage).toContain("loginWithGoogle")
    expect(readSource("./auth/AuthContext.tsx")).toContain('"/auth/google/"')
  })

  it("keeps the API client paths that ship today", () => {
    const client = readSource("./api/client.ts")
    const authContext = readSource("./auth/AuthContext.tsx")
    const tokenStorage = readSource("./auth/tokenStorage.ts")

    for (const path of [
      "/equations/",
      "/equations/${id}/",
      "/progress/",
      "/progress/${eqId}/",
      "/progress/sync/",
      "/analytics/dashboard/",
      "/analytics/event/",
      "/payments/checkout/",
      "/payments/portal/",
      "/auth/me/profile/",
      "/auth/me/avatar/",
    ]) {
      expect(client).toContain(path)
    }

    for (const path of ["/auth/login/", "/auth/register/", "/auth/google/", "/auth/me/"]) {
      expect(authContext).toContain(`"${path}"`)
    }

    expect(tokenStorage).toContain("/auth/refresh/")
  })

  it("keeps the two public contact mailboxes", () => {
    expect([...CONTACT_EMAILS]).toEqual(["mail@sciencebo.uk", "llms@sciencebo.uk"])
  })

  it("keeps the report-an-error control on every info page", () => {
    const reportButton = readSource("./components/ReportIssueButton.tsx")

    expect(reportButton).toContain("REPORT_ISSUE_EMAIL")
    expect(reportButton).toContain("subject")
    expect(reportButton).toContain("pathname")
    expect(readSource("./components/PageFrame.tsx")).toContain("<ReportIssueButton")

    for (const page of [
      "./components/HelpCenterPage.tsx",
      "./components/AboutPage.tsx",
      "./components/LegalDocumentPage.tsx",
      "./components/BlogPage.tsx",
      "./components/ChangelogPage.tsx",
    ]) {
      expect(readSource(page)).toContain("PageFrame")
    }
  })
})
