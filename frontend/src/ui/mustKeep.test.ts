import { describe, expect, it } from "vitest"
import main from "../main.tsx?raw"
import sheet from "../components/ui/sheet.tsx?raw"
import dialog from "../components/ui/dialog.tsx?raw"

const routes = [
  'path="/"',
  'path="/equation/:id"',
  'path="/pro"',
  'path="/pro/success"',
  'path="/pro/cancel"',
  'path="/dashboard"',
  'path="/profile"',
  'path="/settings"',
  'path="/about"',
  'path="/help"',
  'path="/privacy"',
  'path="/terms"',
  'path="/changelog"',
  'path="/blog"',
  'path="/blog/:slug"',
  'path="/login"',
  'path="/signup"',
]

describe("must-keep surfaces", () => {
  it("keeps every public route", () => {
    for (const route of routes) expect(main).toContain(route)
  })

  it("keeps the drawer and dialog shells that carry the motion", () => {
    expect(sheet).toContain("studio-drawer")
    expect(sheet).toContain("data-side={side}")
    expect(sheet).not.toContain("will-change")
    expect(dialog).toContain("studio-dialog")
    expect(dialog).not.toContain("zoom-in-95")
  })
})
