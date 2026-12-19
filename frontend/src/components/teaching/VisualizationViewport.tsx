import type { PointerEvent as ReactPointerEvent, ReactElement, ReactNode, WheelEvent } from "react"
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Maximize2, Minimize2, Minus, Plus, RotateCcw, SlidersHorizontal } from "lucide-react"
import { Button } from "../ui/button"
import { cn } from "../../lib/utils"

const MIN_ZOOM = 0.6
const DEFAULT_ZOOM = 1
const MAX_ZOOM = 2
const BUTTON_ZOOM_STEP = 0.05
const WHEEL_ZOOM_SENSITIVITY = 0.0015
const MIN_PINCH_DISTANCE = 24

const VisualizationViewContext = createContext<{
  registerReset: (reset: () => void) => () => void
  registerInterrupt: (interrupt: () => void) => () => void
  setPanActive: (active: boolean) => void
} | null>(null)

export const useVisualizationView = () => useContext(VisualizationViewContext)

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(value.toFixed(2))))
}

interface VisualizationViewportProps {
  children: ReactNode
  className?: string
  mobileOptimized?: boolean
  flowingPage?: boolean
}

export function VisualizationViewport({
  children,
  className,
  mobileOptimized = false,
  flowingPage = false,
}: VisualizationViewportProps): ReactElement {
  const [zoom, setZoom] = useState(DEFAULT_ZOOM)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [viewControlsOpen, setViewControlsOpen] = useState(false)
  const [hasPan, setPanActive] = useState(false)
  const resettersRef = useRef(new Set<() => void>())
  const interruptersRef = useRef(new Set<() => void>())
  const registerInterrupt = useCallback((interrupt: () => void) => {
    interruptersRef.current.add(interrupt)
    return () => { interruptersRef.current.delete(interrupt) }
  }, [])
  const registerReset = useCallback((reset: () => void) => {
    resettersRef.current.add(reset)
    return () => { resettersRef.current.delete(reset); if (!resettersRef.current.size) setPanActive(false) }
  }, [])
  const viewContext = useMemo(() => ({ registerReset, registerInterrupt, setPanActive }), [registerReset, registerInterrupt])
  const viewportRef = useRef<HTMLDivElement>(null)
  const focusToggleRef = useRef<HTMLButtonElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const pendingAnchorRef = useRef<{ x: number; y: number } | null>(null)
  const activePointersRef = useRef(new Map<number, { x: number; y: number }>())
  const pinchRef = useRef<{ distance: number; zoom: number } | null>(null)

  const zoomPercent = Math.round(zoom * 100)
  const canZoomOut = zoom > MIN_ZOOM
  const canZoomIn = zoom < MAX_ZOOM
  const canReset = zoom !== DEFAULT_ZOOM || hasPan
  const isZoomedOut = zoom < DEFAULT_ZOOM
  const zoomFrameStyle = useMemo(
    () => (zoom > DEFAULT_ZOOM ? { width: `${zoom * 100}%`, height: `${zoom * 100}%` } : undefined),
    [zoom],
  )
  const visualizationStageStyle = useMemo(() => {
    if (zoom > DEFAULT_ZOOM) {
      return {
        width: `${(DEFAULT_ZOOM / zoom) * 100}%`,
        height: `${(DEFAULT_ZOOM / zoom) * 100}%`,
        transform: `scale(${zoom})`,
        transformOrigin: "top left",
        willChange: "transform",
      }
    }

    if (zoom < DEFAULT_ZOOM) {
      return {
        width: "100%",
        height: "100%",
        transform: `scale(${zoom})`,
        transformOrigin: "center center",
        willChange: "transform",
      }
    }

    return undefined
  }, [zoom])

  const captureViewportAnchor = useCallback(() => {
    const element = scrollRef.current
    if (!element) return { x: 0.5, y: 0.5 }

    const scrollWidth = Math.max(element.scrollWidth, element.clientWidth, 1)
    const scrollHeight = Math.max(element.scrollHeight, element.clientHeight, 1)

    return {
      x: (element.scrollLeft + element.clientWidth / 2) / scrollWidth,
      y: (element.scrollTop + element.clientHeight / 2) / scrollHeight,
    }
  }, [])

  const updateZoom = useCallback((recipe: number | ((previous: number) => number)) => {
    setZoom((previous) => {
      const next = clampZoom(typeof recipe === "function" ? recipe(previous) : recipe)
      if (next !== previous) {
        pendingAnchorRef.current = captureViewportAnchor()
      }
      return next
    })
  }, [captureViewportAnchor])

  const adjustZoom = useCallback((delta: number) => {
    updateZoom((previous) => previous + delta)
  }, [updateZoom])

  const resetZoom = useCallback(() => {
    interruptersRef.current.forEach((interrupt) => interrupt())
    updateZoom(DEFAULT_ZOOM)
    resettersRef.current.forEach((reset) => reset())
    setPanActive(false)
  }, [updateZoom])

  const clearPinch = useCallback(() => {
    activePointersRef.current.clear()
    pinchRef.current = null
  }, [])

  const readPinchDistance = useCallback(() => {
    const points = Array.from(activePointersRef.current.values())
    if (points.length < 2) return null

    const [first, second] = points
    return Math.hypot(second.x - first.x, second.y - first.y)
  }, [])

  useLayoutEffect(() => {
    const element = scrollRef.current
    const anchor = pendingAnchorRef.current
    if (!element || !anchor) return

    pendingAnchorRef.current = null

    const scrollWidth = Math.max(element.scrollWidth, element.clientWidth)
    const scrollHeight = Math.max(element.scrollHeight, element.clientHeight)
    const targetLeft = anchor.x * scrollWidth - element.clientWidth / 2
    const targetTop = anchor.y * scrollHeight - element.clientHeight / 2

    element.scrollLeft = Math.max(0, Math.min(scrollWidth - element.clientWidth, targetLeft))
    element.scrollTop = Math.max(0, Math.min(scrollHeight - element.clientHeight, targetTop))
  }, [zoom])

  const handleWheel = useCallback((event: WheelEvent<HTMLDivElement>) => {
    if (!(event.ctrlKey || event.metaKey)) return

    event.preventDefault()

    const delta = -event.deltaY * WHEEL_ZOOM_SENSITIVITY
    if (Math.abs(delta) < 0.0001) return

    updateZoom((previous) => previous * (1 + delta))
  }, [updateZoom])

  const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (!mobileOptimized || event.pointerType === "mouse") return

    activePointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    })

    if (activePointersRef.current.size >= 2) {
      if (!pinchRef.current) interruptersRef.current.forEach((interrupt) => interrupt())
      event.preventDefault()
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Some browser/test environments do not expose pointer capture.
      }

      const distance = readPinchDistance()
      if (distance && distance >= MIN_PINCH_DISTANCE) {
        pinchRef.current = { distance, zoom }
      }
    }
  }, [mobileOptimized, readPinchDistance, zoom])

  const handlePointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (!mobileOptimized || event.pointerType === "mouse") return
    if (!activePointersRef.current.has(event.pointerId)) return

    activePointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    })

    const pinch = pinchRef.current
    if (!pinch) return

    const distance = readPinchDistance()
    if (!distance || distance < MIN_PINCH_DISTANCE) return

    event.preventDefault()
    updateZoom(pinch.zoom * (distance / pinch.distance))
  }, [mobileOptimized, readPinchDistance, updateZoom])

  const handlePointerEnd = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (!mobileOptimized || event.pointerType === "mouse") return

    activePointersRef.current.delete(event.pointerId)
    if (activePointersRef.current.size < 2) {
      pinchRef.current = null
    }

    try {
      event.currentTarget.releasePointerCapture(event.pointerId)
    } catch {
      // Pointer capture is best-effort only.
    }
  }, [mobileOptimized])

  useEffect(() => {
    if (!isFullscreen || typeof document === "undefined") return

    const savedScrollY = window.scrollY
    const root = document.documentElement
    const previousOverscroll = root.style.overscrollBehavior
    root.style.overscrollBehavior = "contain"

    return () => {
      root.style.overscrollBehavior = previousOverscroll
      if (window.scrollY !== savedScrollY && typeof window.scrollTo === "function") {
        window.scrollTo({ top: savedScrollY, behavior: "instant" })
      }
    }
  }, [isFullscreen])

  useEffect(() => clearPinch, [clearPinch, isFullscreen])

  useEffect(() => {
    if (!isFullscreen || typeof window === "undefined") return

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    focusToggleRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        event.stopPropagation()
        interruptersRef.current.forEach((interrupt) => interrupt())
        setIsFullscreen(false)
      } else if (event.key === "Tab") {
        const viewport = viewportRef.current
        if (!viewport) return
        const controls = Array.from(viewport.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])',
        )).filter((control) => control.getClientRects().length > 0)
        const first = controls[0]
        const last = controls[controls.length - 1]
        if (!first || !last) {
          event.preventDefault()
          viewport.focus()
        } else if (event.shiftKey && (document.activeElement === first || !viewport.contains(document.activeElement))) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && (document.activeElement === last || !viewport.contains(document.activeElement))) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown, true)
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true)
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [isFullscreen])

  return (
    <VisualizationViewContext.Provider value={viewContext}>
    <div
      ref={viewportRef}
      role={isFullscreen ? "dialog" : undefined}
      aria-modal={isFullscreen ? true : undefined}
      aria-label={isFullscreen ? "Focused visualization" : undefined}
      tabIndex={isFullscreen ? -1 : undefined}
      data-testid="visualization-viewport"
      data-fullscreen={isFullscreen ? "true" : "false"}
      data-flowing={flowingPage ? "true" : "false"}
      className={cn(
        "relative h-full min-h-0",
        isFullscreen && "fixed inset-0 z-[90] h-[100dvh] bg-[var(--studio-canvas)] px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-[calc(env(safe-area-inset-top,0px)+0.75rem)]",
        className,
      )}
    >
      <div
        className={cn(
          "relative flex h-full min-h-0 flex-col",
          !flowingPage && "studio-surface overflow-hidden rounded-2xl border",
          isFullscreen && "studio-surface overflow-hidden rounded-[18px] border",
        )}
      >
      <div
        className={cn(
          flowingPage
            ? "pointer-events-none absolute right-1 top-1 z-10 flex"
            : "z-10 flex shrink-0 items-center justify-between gap-2 border-b border-[var(--studio-line)] bg-[var(--studio-surface-subtle)]/75 px-3 py-1.5",
        )}
      >
        {!flowingPage && (
          <span className="hidden truncate text-[11px] font-medium text-[var(--studio-muted)] sm:inline">
            Drag diagram elements directly · ⌘/Ctrl + scroll to zoom
          </span>
        )}
        <div
          role="group"
          aria-label="Diagram view controls"
          className={cn(
            "pointer-events-auto flex items-center gap-0.5",
            flowingPage
              ? "rounded-lg bg-[var(--studio-panel)]/95 backdrop-blur-sm"
              : "ml-auto rounded-lg border border-[var(--studio-line)] bg-[var(--studio-control)] px-1 py-0.5",
          )}
        >
          {flowingPage && !isFullscreen && (
            <Button type="button" variant="ghost" size="icon-sm" className="h-11 w-11 rounded-lg text-slate-500 dark:text-slate-300" aria-label="Adjust visualization view" aria-expanded={viewControlsOpen} onClick={() => setViewControlsOpen((open) => !open)}>
              <SlidersHorizontal className="h-4 w-4" />
            </Button>
          )}
          {(!flowingPage || isFullscreen || viewControlsOpen) && <>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="h-10 w-10 rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 sm:h-7 sm:w-7 sm:rounded-md dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Zoom out visualization"
            disabled={!canZoomOut}
            onClick={() => adjustZoom(-BUTTON_ZOOM_STEP)}
          >
            <Minus className="h-3.5 w-3.5" />
          </Button>
          <span
            className="min-w-[3.1rem] text-center text-xs font-semibold tabular-nums text-[var(--studio-muted)] sm:text-[11px]"
            aria-live="polite"
          >
            {zoomPercent}%
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="h-10 w-10 rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 sm:h-7 sm:w-7 sm:rounded-md dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Zoom in visualization"
            disabled={!canZoomIn}
            onClick={() => adjustZoom(BUTTON_ZOOM_STEP)}
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="h-10 w-10 rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 sm:h-7 sm:w-7 sm:rounded-md dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Reset visualization view"
            disabled={!canReset}
            onClick={resetZoom}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
          </>}
            <Button
              ref={focusToggleRef}
              type="button"
              variant="ghost"
              size="icon-sm"
              className="h-11 w-11 rounded-lg text-slate-500 hover:bg-slate-100 sm:h-7 sm:w-7 sm:rounded-md dark:text-slate-300 dark:hover:bg-slate-800 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
              aria-label={isFullscreen ? "Exit focused visualization mode" : "Enter focused visualization mode"}
              onClick={() => { interruptersRef.current.forEach((interrupt) => interrupt()); setIsFullscreen((previous) => !previous) }}
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </Button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className={cn(
          "min-h-0 flex-1 overflow-auto",
          (!flowingPage || isFullscreen || zoom > DEFAULT_ZOOM) && "native-scroll overscroll-contain",
          isZoomedOut && "bg-[var(--studio-canvas)]/60",
        )}
        style={mobileOptimized ? { touchAction: "pan-x pan-y" } : undefined}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={handlePointerEnd}
      >
        <div
          data-testid="visualization-zoom-frame"
          data-zoom-scale={zoomPercent}
          className={cn(
            "h-full w-full min-h-full min-w-full",
            isZoomedOut && "flex items-center justify-center",
          )}
          style={zoomFrameStyle}
        >
          <div
            data-testid="visualization-zoom-stage"
            className={cn(
              zoom === DEFAULT_ZOOM && "h-full w-full",
              zoom > DEFAULT_ZOOM && "min-h-full min-w-full",
              isZoomedOut && "shrink-0",
            )}
            style={visualizationStageStyle}
          >
            <div className="h-full w-full">
              {children}
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
    </VisualizationViewContext.Provider>
  )
}
