(function () {
  try {
    var raw = localStorage.getItem("sciencebouk-settings")
    var theme = "system"
    if (raw) {
      var parsed = JSON.parse(raw)
      if (parsed && (parsed.theme === "light" || parsed.theme === "dark" || parsed.theme === "system")) {
        theme = parsed.theme
      }
    }
    var systemDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
    var resolved = theme === "system" ? (systemDark ? "dark" : "light") : theme
    var root = document.documentElement
    root.classList.toggle("dark", resolved === "dark")
    root.style.colorScheme = resolved
  } catch (_) {
    // Ignore storage/media failures; React SettingsProvider will reconcile on mount.
  }
})()
