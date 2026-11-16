export const SITE_DOMAIN = import.meta.env.VITE_SITE_DOMAIN ?? "sciencebo.uk"
export const SITE_NAME = "Sciencebouk"
export const SITE_URL = `https://${SITE_DOMAIN}`
export const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL ?? "mail@sciencebo.uk"

// Public contact mailboxes. Keep this list to the two delivery-proven
// sciencebo.uk addresses; no other domain may be advertised on the site.
export const CONTACT_EMAILS = ["mail@sciencebo.uk", "llms@sciencebo.uk"] as const
export const LLMS_EMAIL = CONTACT_EMAILS[1]
export const REPORT_ISSUE_EMAIL = CONTACT_EMAILS[0]
export const CONTACT_REPLY_NOTE =
  "We read every message. We can't always reply personally, but every message is taken into account."

// Repository URL stays separate from the public app domain.
export const GITHUB_URL = import.meta.env.VITE_GITHUB_URL ?? "https://github.com/alikatgh/sciencebouk"
