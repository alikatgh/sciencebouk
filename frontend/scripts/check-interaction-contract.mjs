import { readFileSync } from "node:fs"

const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8")
const required = [
  "--ease-out: cubic-bezier(0.23, 1, 0.32, 1)",
  "--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)",
  "scale: 0.97",
  "touch-action: manipulation",
  "font-size: 16px",
  "overscroll-behavior: none",
  "studio-drawer-in-left",
]

const missing = required.filter((snippet) => !css.includes(snippet))
const usesEaseIn = /(?:^|[^-\w])ease-in(?:[^-\w]|$)/.test(css)
if (missing.length || css.includes("will-change") || usesEaseIn) {
  console.error("Interaction contract failed.")
  for (const snippet of missing) console.error("missing:", snippet)
  if (css.includes("will-change")) console.error("will-change is still set")
  if (usesEaseIn) console.error("ease-in is used for UI motion")
  process.exit(1)
}
