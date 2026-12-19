import { useCallback, useEffect, useRef, useState } from "react"
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom"
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, Sparkles } from "lucide-react"
import { InlineMath } from "react-katex"
import "katex/dist/katex.min.css"
import { useAuth } from "./AuthContext"
import { sanitizeNextPath } from "./navigation"
import { API_BASE } from "../config/api"
import { SITE_NAME, SUPPORT_EMAIL } from "../config/site"
import { useOptionalSettings } from "../settings/SettingsContext"
import { BrandMark } from "../components/BrandMark"
import { ThemeToggle } from "../components/ThemeToggle"
import { Button } from "../components/ui/button"
import { Input } from "../components/ui/input"

function getEnvGoogleClientId(): string {
  return import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ""
}

function getEnvInvitesRequired(): boolean {
  return import.meta.env.VITE_INVITES_REQUIRED === "1"
}

interface GoogleCredentialResponse {
  credential: string
}

interface AuthConfigResponse {
  invites_required?: boolean
  google_client_id?: string
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: { client_id: string; callback: (r: GoogleCredentialResponse) => void }) => void
          renderButton: (el: HTMLElement, config: object) => void
          prompt: () => void
        }
      }
    }
    __formulasGoogleInitClientId?: string
  }
}

interface AuthPageProps {
  mode: "login" | "signup"
}

export default function AuthPage({ mode }: AuthPageProps) {
  const { login, register, loginWithGoogle, isAuthenticated, loading: authLoading } = useAuth()
  const settingsCtx = useOptionalSettings()
  const resolvedTheme = settingsCtx?.resolvedTheme ?? "light"

  const [googleClientId, setGoogleClientId] = useState(getEnvGoogleClientId)
  const [invitesRequired, setInvitesRequired] = useState(getEnvInvitesRequired)
  const [previewMass, setPreviewMass] = useState(3.0)

  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const nextUrl = sanitizeNextPath(searchParams.get("next"))

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [inviteCode, setInviteCode] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState("")
  const [confirmError, setConfirmError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const emailRef = useRef<HTMLInputElement>(null)
  const googleBtnRef = useRef<HTMLDivElement>(null)
  const googleCallbackRef = useRef<(response: GoogleCredentialResponse) => Promise<void>>(async () => {})
  const [googleError, setGoogleError] = useState("")

  // Sync runtime auth capabilities from backend so open signup and Google OAuth
  // always match server configuration without stale frontend assumptions.
  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()

    async function loadAuthConfig() {
      try {
        const res = await fetch(`${API_BASE}/auth/config/`, { signal: controller.signal })
        if (!res.ok) return
        const data = (await res.json()) as AuthConfigResponse
        if (cancelled) return
        if (typeof data.invites_required === "boolean") {
          setInvitesRequired(data.invites_required)
        }
        if (typeof data.google_client_id === "string" && data.google_client_id.trim()) {
          setGoogleClientId(data.google_client_id.trim())
        }
      } catch {
        // Offline or mocked environment: keep build-time env defaults.
      }
    }

    void loadAuthConfig()
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [])

  // Load Google Identity Services script once when a client ID is configured
  useEffect(() => {
    if (!googleClientId) return
    if (document.getElementById("google-gsi")) return
    const script = document.createElement("script")
    script.id = "google-gsi"
    script.src = "https://accounts.google.com/gsi/client"
    script.async = true
    script.defer = true
    document.head.appendChild(script)
  }, [googleClientId])

  useEffect(() => {
    googleCallbackRef.current = async ({ credential }: GoogleCredentialResponse) => {
      setGoogleError("")
      try {
        await loginWithGoogle(credential, mode === "signup" && invitesRequired ? inviteCode : "")
        navigate(nextUrl, { replace: true })
      } catch (err) {
        const fallback =
          mode === "signup"
            ? invitesRequired
              ? "Google sign-up failed. Check your invite code and try again."
              : "Google sign-up failed. Please try again."
            : "Google sign-in failed. Please try again."
        setGoogleError(err instanceof Error && err.message ? err.message : fallback)
      }
    }
  }, [inviteCode, invitesRequired, loginWithGoogle, mode, navigate, nextUrl])

  // Render Google Identity button whenever client ID, mode, or theme changes
  useEffect(() => {
    if (!googleClientId) return
    const init = () => {
      if (!window.google || !googleBtnRef.current) return

      if (window.__formulasGoogleInitClientId !== googleClientId) {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: (response) => {
            void googleCallbackRef.current(response)
          },
        })
        window.__formulasGoogleInitClientId = googleClientId
      }

      googleBtnRef.current.innerHTML = ""
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        type: "standard",
        theme: resolvedTheme === "dark" ? "filled_black" : "outline",
        size: "large",
        shape: "rectangular",
        width: Math.min(380, googleBtnRef.current.offsetWidth || 340),
        text: mode === "login" ? "signin_with" : "signup_with",
      })
    }

    if (window.google) {
      init()
    } else {
      const script = document.getElementById("google-gsi")
      if (script) script.addEventListener("load", init)
      return () => script?.removeEventListener("load", init)
    }
  }, [googleClientId, mode, resolvedTheme])

  useEffect(() => {
    emailRef.current?.focus()
  }, [mode])

  // Clear form state when switching modes
  useEffect(() => {
    setError("")
    setConfirmError("")
    setGoogleError("")
    setEmail("")
    setPassword("")
    setConfirmPassword("")
    setInviteCode("")
    setShowPassword(false)
    setShowConfirm(false)
  }, [mode])

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      setError("")
      setConfirmError("")

      if (mode === "signup" && password !== confirmPassword) {
        setConfirmError("Passwords do not match")
        return
      }

      if (mode === "signup" && password.length < 8) {
        setConfirmError("Password must be at least 8 characters")
        return
      }

      setSubmitting(true)
      try {
        if (mode === "login") {
          await login(email, password)
        } else {
          await register(email, password, invitesRequired ? inviteCode : "")
        }
        navigate(nextUrl, { replace: true })
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong")
      } finally {
        setSubmitting(false)
      }
    },
    [mode, email, password, confirmPassword, inviteCode, invitesRequired, login, register, navigate, nextUrl],
  )

  if (!authLoading && isAuthenticated) {
    return <Navigate to={nextUrl} replace />
  }

  const isLogin = mode === "login"
  const nextQuery = nextUrl === "/" ? "" : `?next=${encodeURIComponent(nextUrl)}`
  const pointT = (previewMass - 0.5) / 4.5
  const dotX = 42 + pointT * 268
  const dotY = 128 - pointT * 98
  const energyCoeff = (previewMass * 8.98755).toFixed(1)

  return (
    <main
      className="studio-shell flex min-h-[100dvh] flex-col px-4 sm:px-8"
      style={{
        paddingTop: "calc(env(safe-area-inset-top, 0px) + 1rem)",
        paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 1.5rem)",
      }}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 py-2">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-2.5 rounded-xl font-display text-lg font-extrabold tracking-tight text-[var(--studio-ink)] transition hover:text-ocean"
            >
              <BrandMark className="h-8 w-8 text-ocean" />
              <span>{SITE_NAME}</span>
            </Link>
            <Link
              to="/"
              className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--studio-muted)] transition hover:bg-[var(--studio-surface-subtle)] hover:text-[var(--studio-ink)] sm:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to equations
            </Link>
          </div>
          <ThemeToggle compact />
        </header>

        <div className="my-auto grid items-center gap-10 py-6 lg:grid-cols-[1.08fr_0.96fr] lg:gap-16 lg:py-8">
          <section className="hidden min-w-0 lg:block" aria-label="Explore science with ScienceBouk">
            <p className="inline-flex items-center gap-2 rounded-full border border-[var(--studio-line)] bg-[var(--studio-panel)] px-3 py-1 text-xs font-semibold text-[var(--studio-muted)]">
              <Sparkles className="h-3.5 w-3.5 text-ocean" aria-hidden="true" />
              81 interactive equations · free to explore
            </p>
            <h2 className="mt-5 max-w-lg font-display text-5xl font-bold leading-[1.08] tracking-tight text-[var(--studio-ink)]">
              A little curiosity.
              <br />
              A whole new understanding.
            </h2>
            <p className="mt-4 max-w-md text-base leading-7 text-[var(--studio-muted)]">
              Move a variable. Watch what happens. Save streaks, completed lessons, and worked intuition across devices.
            </p>

            <div className="scene-stage studio-surface mt-7 overflow-hidden rounded-2xl border p-6 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[var(--studio-ink)]">Mass–energy equivalence</p>
                  <p className="text-xs text-[var(--studio-muted)]">Drag the slider to test the relationship</p>
                </div>
                <span className="rounded-lg bg-[var(--studio-tint)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--studio-accent)]">
                  E = {energyCoeff} × 10¹⁶ J
                </span>
              </div>

              <svg viewBox="0 0 360 156" className="mt-4 w-full" aria-hidden="true">
                <line x1="42" y1="30" x2="318" y2="30" stroke="var(--scene-grid)" strokeDasharray="3 4" />
                <line x1="42" y1="79" x2="318" y2="79" stroke="var(--scene-grid)" strokeDasharray="3 4" />
                <path d="M42 128 H322 M42 128 V20" stroke="var(--scene-hair)" strokeWidth="1.5" />
                <path d="M42 128 L310 30" fill="none" stroke="var(--studio-accent)" strokeWidth="3" strokeLinecap="round" />
                <line x1={dotX} y1="128" x2={dotX} y2={dotY} stroke="var(--studio-accent)" strokeOpacity="0.45" strokeDasharray="4 4" />
                <line x1="42" y1={dotY} x2={dotX} y2={dotY} stroke="var(--studio-accent)" strokeOpacity="0.45" strokeDasharray="4 4" />
                <circle cx={dotX} cy={dotY} r="7" fill="var(--studio-accent)" stroke="var(--scene-surface)" strokeWidth="3" />
                <text x={dotX} y="147" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--scene-muted)">
                  m = {previewMass.toFixed(1)} kg
                </text>
                <text x="50" y="25" fontSize="12" fontWeight="600" fill="var(--scene-muted)">
                  energy (E)
                </text>
              </svg>

              <div className="mt-3 flex items-center gap-4 border-t border-[var(--studio-line)] pt-4">
                <span className="shrink-0 text-lg text-[var(--studio-accent)]" aria-hidden="true">
                  <InlineMath math="E = mc^2" />
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={5}
                  step={0.1}
                  value={previewMass}
                  onChange={(e) => setPreviewMass(Number(e.target.value))}
                  aria-label="Preview mass in kilograms"
                  className="science-slider flex-1"
                  style={{ ["--slider-progress" as string]: `${Math.round(pointT * 100)}%` }}
                />
              </div>
            </div>

            <Link
              to="/equation/1"
              className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--studio-accent)] hover:underline"
            >
              Try an equation without an account <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </section>

          <section className="studio-surface mx-auto w-full max-w-md rounded-2xl border p-6 shadow-sm sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div className="inline-flex rounded-xl border border-[var(--studio-line)] bg-[var(--studio-surface-subtle)] p-1">
                <Link
                  to={`/login${nextQuery}`}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    isLogin
                      ? "bg-[var(--studio-panel)] text-[var(--studio-ink)] shadow-sm"
                      : "text-[var(--studio-muted)] hover:text-[var(--studio-ink)]"
                  }`}
                >
                  Sign in
                </Link>
                <Link
                  to={`/signup${nextQuery}`}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    !isLogin
                      ? "bg-[var(--studio-panel)] text-[var(--studio-ink)] shadow-sm"
                      : "text-[var(--studio-muted)] hover:text-[var(--studio-ink)]"
                  }`}
                >
                  Create account
                </Link>
              </div>
              <span className="inline-flex rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                Free access
              </span>
            </div>

            <div className="mb-5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--studio-ink)] sm:text-[1.75rem]">
                {isLogin ? "Welcome back" : "Create your account"}
              </h1>
              <p className="mt-1.5 text-sm leading-6 text-[var(--studio-muted)]">
                {isLogin
                  ? "Sign in with email or Google to pick up where you left off."
                  : invitesRequired
                    ? "Join with your invite code. Core access stays free."
                    : "Sign up free with email to sync progress, streaks, and notes."}
              </p>
            </div>

            {googleClientId && (
              <div className="mb-5">
                <div
                  ref={googleBtnRef}
                  className="flex min-h-[44px] w-full items-center justify-center overflow-hidden rounded-xl"
                />
                {googleError && (
                  <p role="alert" className="mt-2 text-center text-sm font-medium text-ember">
                    {googleError}
                  </p>
                )}
                <div className="relative mt-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-[var(--studio-line)]" />
                  <span className="text-xs font-medium text-[var(--studio-muted)]">or continue with email</span>
                  <div className="h-px flex-1 bg-[var(--studio-line)]" />
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-[var(--studio-ink)]">
                  Email
                </label>
                <Input
                  ref={emailRef}
                  id="email"
                  type="email"
                  autoComplete={isLogin ? "username" : "email"}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="min-h-11"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label htmlFor="password" className="block text-sm font-medium text-[var(--studio-ink)]">
                    Password
                  </label>
                  {isLogin && (
                    <a
                      href={`mailto:${SUPPORT_EMAIL}`}
                      className="text-xs font-medium text-[var(--studio-accent)] hover:underline"
                    >
                      Forgot password?
                    </a>
                  )}
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isLogin ? "Enter your password" : "At least 8 characters"}
                    className="min-h-11 pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--studio-muted)] transition hover:bg-[var(--studio-surface-subtle)] hover:text-[var(--studio-ink)]"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {!isLogin && (
                  <p className="mt-1 text-xs text-[var(--studio-muted)]">Must be at least 8 characters</p>
                )}
              </div>

              {!isLogin && invitesRequired && (
                <div>
                  <label htmlFor="inviteCode" className="mb-1.5 block text-sm font-medium text-[var(--studio-ink)]">
                    Invite code
                  </label>
                  <Input
                    id="inviteCode"
                    type="text"
                    autoComplete="one-time-code"
                    required
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="SCB-XXXX-XXXX-XXXX"
                    className="min-h-11"
                  />
                  <p className="mt-1 text-xs text-[var(--studio-muted)]">
                    We are opening accounts through invites first.
                  </p>
                </div>
              )}

              {!isLogin && (
                <div>
                  <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-medium text-[var(--studio-ink)]">
                    Confirm password
                  </label>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      type={showConfirm ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value)
                        if (confirmError) setConfirmError("")
                      }}
                      placeholder="Re-enter your password"
                      className="min-h-11 pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--studio-muted)] transition hover:bg-[var(--studio-surface-subtle)] hover:text-[var(--studio-ink)]"
                      aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                    >
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {confirmError && (
                    <p role="alert" className="mt-1.5 text-sm font-medium text-ember">
                      {confirmError}
                    </p>
                  )}
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-ember dark:border-red-900/50 dark:bg-red-950/40"
                >
                  {error}
                </p>
              )}

              <Button type="submit" disabled={submitting} className="min-h-[46px] w-full rounded-xl" size="lg">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {isLogin ? "Signing in..." : "Creating account..."}
                  </>
                ) : isLogin ? (
                  "Sign in with email"
                ) : (
                  "Create free account"
                )}
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-[var(--studio-muted)]">
              {isLogin ? (
                <>
                  Don&apos;t have an account?{" "}
                  <Link to={`/signup${nextQuery}`} className="font-semibold text-[var(--studio-accent)] hover:underline">
                    Sign up
                  </Link>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <Link to={`/login${nextQuery}`} className="font-semibold text-[var(--studio-accent)] hover:underline">
                    Sign in
                  </Link>
                </>
              )}
            </p>

            <p className="mt-5 border-t border-[var(--studio-line)] pt-4 text-center text-xs text-[var(--studio-muted)]">
              <Link to="/privacy" className="hover:text-[var(--studio-accent)] hover:underline">
                Privacy policy
              </Link>
              <span aria-hidden="true" className="mx-2.5">
                ·
              </span>
              <Link to="/terms" className="hover:text-[var(--studio-accent)] hover:underline">
                Terms of service
              </Link>
            </p>
          </section>
        </div>
      </div>
    </main>
  )
}
