import type { ReactElement } from "react"
import { CONTACT_EMAILS, CONTACT_REPLY_NOTE } from "../config/site"

const CONTACT_EMAIL_NOTES: Record<string, string> = {
  "mail@sciencebo.uk": "General questions and support.",
  "llms@sciencebo.uk": "AI assistants and machine-readable data.",
}

interface ContactEmailsProps {
  className?: string
  showNote?: boolean
}

/** The only public mailboxes the site may advertise. */
export function ContactEmails({ className = "", showNote = true }: ContactEmailsProps): ReactElement {
  return (
    <div className={`min-w-0 text-sm ${className}`}>
      <ul className="space-y-1.5">
        {CONTACT_EMAILS.map((email) => (
          <li key={email} className="min-w-0">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <a
                href={`mailto:${email}`}
                className="inline-flex min-h-10 max-w-full items-center break-all font-semibold text-ocean underline-offset-4 transition-colors hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
              >
                {email}
              </a>
              <span className="text-slate-400 dark:text-slate-500">{CONTACT_EMAIL_NOTES[email]}</span>
            </div>
            {showNote && email === "mail@sciencebo.uk" ? (
              <p className="max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">{CONTACT_REPLY_NOTE}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}
