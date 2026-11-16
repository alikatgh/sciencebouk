import type { ReactElement } from "react"
import { useLocation } from "react-router-dom"
import { Flag } from "lucide-react"
import { Button } from "./ui/button"
import { REPORT_ISSUE_EMAIL, SITE_URL } from "../config/site"

const REPORT_SUBJECT_PREFIX = "Report an error"

export function buildReportIssueHref(pathname: string, search = "", hash = ""): string {
  const pageUrl = `${SITE_URL}${pathname}${search}${hash}`
  const subject = `${REPORT_SUBJECT_PREFIX}: ${pageUrl}`
  const body = `Page: ${pageUrl}\n\nWhat went wrong:\n`
  return `mailto:${REPORT_ISSUE_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

interface ReportIssueButtonProps {
  className?: string
}

/**
 * Visible on every info page through PageFrame. The subject carries the exact
 * page URL so reports arrive with context; the copy promises no quick fix.
 */
export function ReportIssueButton({ className = "" }: ReportIssueButtonProps): ReactElement {
  const { pathname, search, hash } = useLocation()

  return (
    <div className={`flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between ${className}`}>
      <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">
        Spotted a mistake on this page? Tell us what went wrong.
      </p>
      <Button asChild variant="outline" className="shrink-0 justify-center rounded-full active:scale-[0.98]">
        <a
          href={buildReportIssueHref(pathname, search, hash)}
          aria-label="Report an error (Сообщить об ошибке)"
          title="Report an error"
        >
          <Flag aria-hidden="true" className="h-4 w-4" />
          Report an error
        </a>
      </Button>
    </div>
  )
}
