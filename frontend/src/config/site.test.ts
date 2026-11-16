import { describe, expect, it } from "vitest"
import {
  CONTACT_EMAILS,
  CONTACT_REPLY_NOTE,
  LLMS_EMAIL,
  REPORT_ISSUE_EMAIL,
  SUPPORT_EMAIL,
} from "./site"

describe("public site contact details", () => {
  it("lists only the two delivery-proven sciencebo.uk mailboxes", () => {
    expect(SUPPORT_EMAIL).toBe("mail@sciencebo.uk")
    expect(LLMS_EMAIL).toBe("llms@sciencebo.uk")
    expect(REPORT_ISSUE_EMAIL).toBe("mail@sciencebo.uk")
    expect([...CONTACT_EMAILS]).toEqual(["mail@sciencebo.uk", "llms@sciencebo.uk"])
    expect(CONTACT_EMAILS.every((email) => email.endsWith("@sciencebo.uk"))).toBe(true)
  })

  it("keeps the approved reply note without a legal deadline", () => {
    expect(CONTACT_REPLY_NOTE).toBe(
      "We read every message. We can't always reply personally, but every message is taken into account.",
    )
    expect(CONTACT_REPLY_NOTE.toLowerCase()).not.toContain("deadline")
    expect(CONTACT_REPLY_NOTE.toLowerCase()).not.toContain("working day")
    expect(CONTACT_REPLY_NOTE.toLowerCase()).not.toContain("legal")
  })
})
