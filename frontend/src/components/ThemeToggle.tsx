import type { ReactElement } from "react"
import { Moon, Sun } from "lucide-react"
import { useOptionalSettings } from "../settings/SettingsContext"
import { cn } from "../lib/utils"

interface ThemeToggleProps {
  className?: string
  compact?: boolean
}

export function ThemeToggle({ className, compact = false }: ThemeToggleProps): ReactElement | null {
  const ctx = useOptionalSettings()
  if (!ctx) return null
  const { resolvedTheme, update } = ctx
  const isDark = resolvedTheme === "dark"

  return (
    <button
      type="button"
      onClick={() => update("theme", isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg border border-[var(--studio-line)] bg-[var(--studio-control)] text-slate-600 outline-none transition hover:border-[var(--studio-border-strong)] hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-ocean dark:text-slate-300 dark:hover:text-white",
        compact ? "h-10 w-10 sm:h-9 sm:w-9" : "h-11 w-11",
        className,
      )}
    >
      {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
    </button>
  )
}
