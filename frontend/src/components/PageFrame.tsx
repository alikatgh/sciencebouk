import { useLayoutEffect, type ReactNode } from "react"
import { useLocation } from "react-router-dom"
import { TopNav } from "./TopNav"
import { Footer } from "./Footer"

interface PageFrameProps {
  children: ReactNode
  title?: string
  description?: string
  actions?: ReactNode
  className?: string
}

/** Shared reading and account surface; the equation workspace has its own shell. */
export function PageFrame({ children, title, description, actions, className = "" }: PageFrameProps) {
  const { pathname, hash } = useLocation()

  useLayoutEffect(() => {
    // Reading pages start at their heading; leave anchor navigation to its target.
    if (!hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" })
  }, [pathname, hash])

  return (
    <div className="studio-shell flex min-h-[100dvh] flex-col">
      <TopNav showBack />
      <main className={`mx-auto w-full max-w-6xl flex-1 px-4 py-8 pb-[calc(env(safe-area-inset-bottom,0px)+2rem)] sm:px-6 sm:py-12 lg:px-8 ${className}`}>
        {title && (
          <header className="mb-8 flex flex-col gap-5 border-b border-[var(--studio-line)] pb-7 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--studio-ink)] sm:text-4xl">{title}</h1>
              {description && <p className="mt-3 text-base leading-7 text-[var(--studio-muted)]">{description}</p>}
            </div>
            {actions && <div className="shrink-0">{actions}</div>}
          </header>
        )}
        {children}
      </main>
      <Footer />
    </div>
  )
}
