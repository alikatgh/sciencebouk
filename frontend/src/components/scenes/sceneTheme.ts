export const SCENE_STAGE_CLASS =
  "scene-stage studio-surface h-full w-full min-h-0 overflow-hidden rounded-2xl border"

export type ScenePalette = {
  ink: string
  muted: string
  faint: string
  hair: string
  grid: string
  surface: string
  surfaceSubtle: string
  control: string
  controlStroke: string
}

const FALLBACK: ScenePalette = {
  ink: "#131d35",
  muted: "#4b5c76",
  faint: "#7d8fa8",
  hair: "#cbd6e6",
  grid: "#e8eef6",
  surface: "#ffffff",
  surfaceSubtle: "#f3f6fb",
  control: "#ffffff",
  controlStroke: "#cbd6e6",
}

export function readScenePalette(el: Element): ScenePalette {
  const cs = getComputedStyle(el)
  const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback
  return {
    ink: v("--scene-ink", FALLBACK.ink),
    muted: v("--scene-muted", FALLBACK.muted),
    faint: v("--scene-faint", FALLBACK.faint),
    hair: v("--scene-hair", FALLBACK.hair),
    grid: v("--scene-grid", FALLBACK.grid),
    surface: v("--scene-surface", FALLBACK.surface),
    surfaceSubtle: v("--scene-surface-subtle", FALLBACK.surfaceSubtle),
    control: v("--scene-control", FALLBACK.control),
    controlStroke: v("--scene-control-stroke", FALLBACK.controlStroke),
  }
}
