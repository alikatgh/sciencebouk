import * as React from "react"
import { cn } from "../../lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-xl border border-[var(--studio-line)] bg-[var(--studio-control)] px-3.5 py-2 text-base text-[var(--studio-ink)] transition-colors placeholder:text-slate-400 hover:border-[var(--studio-border-strong)] focus-visible:border-ocean focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean/25 disabled:cursor-not-allowed disabled:opacity-50 dark:placeholder:text-slate-500 sm:text-sm",
          className,
        )}
        ref={ref}
        {...props}
      />
    )
  },
)
Input.displayName = "Input"

export { Input }
