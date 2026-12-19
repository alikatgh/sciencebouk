import type { FormEvent, ReactElement } from "react"
import { useState } from "react"
import { ArrowUpRight, Check, Copy, Mail, ShieldCheck, Smartphone, Sparkles } from "lucide-react"
import { SUPPORT_EMAIL } from "../config/site"

const PLAY_INTERNAL_TEST_URL = "https://play.google.com/apps/internaltest/4700828426110585094"

const TESTER_STEPS = [
  {
    number: "01",
    duration: "10 sec",
    title: "Send your Google Play email",
    detail: "Drop the Gmail you use on Google Play so we whitelist you on the official test track and lock in your free Pro reward.",
  },
  {
    number: "02",
    duration: "30 sec",
    title: "Install directly from Google Play",
    detail: "Tap Accept invite on Play Store. Standard 13 MB signed download on Android 8+ — zero APKs, zero sideloading.",
  },
  {
    number: "03",
    duration: "20 sec",
    title: "Try 2 labs & keep Pro free",
    detail: "Drag variables in Pythagoras, Fourier, or Snell's Law offline and send one line of feedback. You get 1 year of ScienceBook Pro free on launch.",
  },
] as const

const PRO_PERKS = [
  "1 year of ScienceBook Pro free when it launches (Android, iOS, macOS & web)",
  "14 native offline visual labs today — all 81 equations unlocked with Pro",
  "Unlimited SM-2 spaced-repetition decks and cross-device progress sync",
  "Direct line to the builder: bugs & equation requests ship in days",
] as const

export function AndroidTestersSection(): ReactElement {
  const [testerEmail, setTesterEmail] = useState("")
  const [feedback, setFeedback] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const trimmedEmail = testerEmail.trim()
  const mailtoSubject = encodeURIComponent("ScienceBook Android Beta Tester — Claim Free Pro")
  const mailtoBody = encodeURIComponent(
    [
      "Hi ScienceBook team,",
      "",
      `Please add my Google Play email to the ScienceBook Android beta: ${trimmedEmail || "<your-gmail@gmail.com>"}`,
      "",
      "I'd like to test the Android app and lock in my Founding Tester 1-year free ScienceBook Pro access.",
    ].join("\n"),
  )
  const inviteMailto = `mailto:${SUPPORT_EMAIL}?subject=${mailtoSubject}&body=${mailtoBody}`

  function handleRequestInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFeedback("Enter the Gmail address you use in Google Play so we can add you to the tester list.")
      return
    }
    setFeedback(`Invite draft ready for ${trimmedEmail}. Send the email (or copy ${SUPPORT_EMAIL}) and we'll enable your Google Play access + tag your Founding Tester Pro perk.`)
    if (typeof window !== "undefined") {
      window.location.href = inviteMailto
    }
  }

  async function handleCopyEmail() {
    try {
      await navigator.clipboard?.writeText(SUPPORT_EMAIL)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setFeedback(`Send your Google Play email to ${SUPPORT_EMAIL} with subject "ScienceBook Android Beta".`)
    }
  }

  return (
    <section
      id="android-beta"
      aria-labelledby="android-beta-heading"
      className="mb-12 scroll-mt-24 overflow-hidden rounded-[22px] border border-[#c7d4f6] bg-[linear-gradient(135deg,#eef3ff_0%,#f7f6f2_56%,#ebf7f4_100%)] p-6 dark:border-[#243963] dark:bg-[linear-gradient(135deg,#0f1d3a_0%,#10192d_58%,#0d2427_100%)] sm:mb-14 sm:p-8"
    >
      <div className="grid gap-8 lg:grid-cols-[1.1fr_.9fr] lg:items-start">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#bfd0fb] bg-white/85 px-3 py-1 text-xs font-semibold tracking-wide text-ocean dark:border-[#2c467a] dark:bg-[#142548] dark:text-[#8eb1ff]">
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>SCIENCEBOOK ANDROID · FOUNDING TESTERS</span>
          </div>

          <h2
            id="android-beta-heading"
            className="mt-4 font-display text-[1.75rem] font-bold leading-[1.15] tracking-[-.04em] text-ink dark:text-slate-100 sm:text-[2.15rem]"
          >
            Test ScienceBook on Android — get{" "}
            <span className="text-ocean dark:text-[#7da5ff]">ScienceBook Pro free</span> at launch.
          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
            Our native Android app (<strong className="font-semibold text-ink dark:text-white">v1.1.0</strong>) is live on Google Play testing with 14 offline interactive labs. Joining takes under a minute, requires zero sideloading, and locks in{" "}
            <strong className="font-semibold text-aqua dark:text-emerald-300">1 year of ScienceBook Pro free</strong>{" "}
            as a thank-you for early feedback.
          </p>

          <ol className="mt-6 grid gap-3 sm:grid-cols-3">
            {TESTER_STEPS.map((step) => (
              <li
                key={step.number}
                className="rounded-2xl border border-white/80 bg-white/85 p-4 dark:border-[#223456] dark:bg-[#132038]/90"
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="font-mono text-ocean dark:text-[#8eb1ff]">{step.number}</span>
                  <span className="text-slate-500 dark:text-slate-400">{step.duration}</span>
                </div>
                <h3 className="mt-2 font-display text-sm font-bold text-ink dark:text-slate-100">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {step.detail}
                </p>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-2xl border border-[var(--studio-line)] bg-[var(--studio-panel)] p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-aqua dark:text-emerald-300">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Founding tester leverage</span>
          </div>

          <ul className="mt-3 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
            {PRO_PERKS.map((perk) => (
              <li key={perk} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-aqua dark:text-emerald-300" aria-hidden="true" />
                <span>{perk}</span>
              </li>
            ))}
          </ul>

          <form onSubmit={handleRequestInvite} className="mt-5 space-y-3" noValidate>
            <label htmlFor="android-tester-email" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Your Google Play email (to whitelist + reserve Free Pro)
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="android-tester-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={testerEmail}
                onChange={(event) => {
                  setTesterEmail(event.target.value)
                  if (feedback) setFeedback(null)
                }}
                placeholder="you@gmail.com"
                className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--studio-line)] bg-[var(--studio-control)] px-3.5 text-sm text-ink outline-none focus:border-ocean focus:ring-2 focus:ring-ocean/15 dark:text-slate-100"
              />
              <button
                type="submit"
                className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-ocean px-4 text-sm font-semibold text-white transition hover:bg-[#1a3cb8]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                Claim Beta + Free Pro
              </button>
            </div>
            {feedback && (
              <p role="status" className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {feedback}
              </p>
            )}
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[var(--studio-line)] pt-4">
            <a
              href={PLAY_INTERNAL_TEST_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--studio-line)] bg-[var(--studio-surface-subtle)] px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-ocean hover:text-ocean dark:text-slate-100 dark:hover:border-[#6e9bff] dark:hover:text-[#8eb1ff]"
            >
              Already invited? Open Google Play opt-in
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => void handleCopyEmail()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-600 transition hover:text-ocean dark:text-slate-400 dark:hover:text-[#8eb1ff]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-aqua dark:text-emerald-300" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
              {copied ? `Copied ${SUPPORT_EMAIL}` : `Copy ${SUPPORT_EMAIL}`}
            </button>
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-aqua dark:text-emerald-300" aria-hidden="true" />
            <span>Official Google Play signed build (`com.aulenor.sciencebouk`) · macOS App Store in review · iOS coming next.</span>
          </p>
        </div>
      </div>
    </section>
  )
}
