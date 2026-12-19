import type { ReactElement, RefObject } from "react"
import { lazy, memo, Suspense, useMemo, useState } from "react"
import {
  BarChart3,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Star,
  User,
} from "lucide-react"
import { Button } from "../ui/button"
import { Progress } from "../ui/progress"
import { ScrollArea } from "../ui/scroll-area"
import { ErrorBoundary } from "../ErrorBoundary"
import type { EquationSummary } from "../../data/equationManifest"
import type { EquationProgress } from "../../progress/useProgress"
import { useFavoriteIds } from "../../lib/useFavorites"
import { ResizablePanel } from "../ui/resizable-panel"
import { SITE_NAME } from "../../config/site"
import { BrandMark } from "../BrandMark"
import { EquationLibrarySearch, EquationList, GroupedEquationList, SidebarAccount } from "./EquationSidebarShared"

const SIDEBAR_DEFAULT_WIDTH = 248
const SIDEBAR_MIN_WIDTH = 224
const SIDEBAR_MAX_WIDTH = 400

const EquationBrowserDrawer = lazy(() =>
  import("./EquationBrowserDrawer").then((module) => ({ default: module.EquationBrowserDrawer })),
)

interface EquationBrowserSidebarProps {
  equations: EquationSummary[]
  filteredEquations: EquationSummary[] | null
  selectedId: number
  sidebarOpen: boolean
  drawerOpen: boolean
  searchQuery: string
  dark: boolean
  completedCount: number
  total: number
  totalTimeMinutes: number
  progressByEquation: Map<number, EquationProgress>
  prevEquation: EquationSummary | null
  nextEquation: EquationSummary | null
  isAuthenticated: boolean
  isPro: boolean
  userEmail?: string
  userInitial: string
  searchInputRef: RefObject<HTMLInputElement | null>
  drawerSearchInputRef: RefObject<HTMLInputElement | null>
  focusDrawerSearch: boolean
  onSelectEquation: (id: number) => void
  onSearchChange: (value: string) => void
  onClearSearch: () => void
  onOpenDrawer: (open: boolean) => void
  onToggleSidebar: () => void
  onToggleTheme: () => void
  onGoHome: () => void
  onOpenDashboard?: () => void
  onOpenProfile: () => void
  onOpenAuth: () => void
  onOpenPro: () => void
  onLogout: () => void
}

function EquationBrowserSidebarComponent({
  equations,
  filteredEquations,
  selectedId,
  sidebarOpen,
  drawerOpen,
  searchQuery,
  dark,
  completedCount,
  total,
  totalTimeMinutes,
  progressByEquation,
  prevEquation,
  nextEquation,
  isAuthenticated,
  isPro,
  userEmail,
  userInitial,
  searchInputRef,
  drawerSearchInputRef,
  focusDrawerSearch,
  onSelectEquation,
  onSearchChange,
  onClearSearch,
  onOpenDrawer,
  onToggleSidebar,
  onToggleTheme,
  onGoHome,
  onOpenDashboard,
  onOpenProfile,
  onOpenAuth,
  onOpenPro,
  onLogout,
}: EquationBrowserSidebarProps): ReactElement {
  const [showSavedOnly, setShowSavedOnly] = useState(false)
  const favoriteIds = useFavoriteIds()
  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds])
  const baseEquations = filteredEquations ?? equations
  const visibleEquations = useMemo(
    () => (showSavedOnly ? baseEquations.filter((eq) => favoriteSet.has(eq.id)) : baseEquations),
    [baseEquations, showSavedOnly, favoriteSet],
  )
  const completionPercent = total > 0 ? (completedCount / total) * 100 : 0
  const completionLabel = `${completedCount} of ${total} equations completed`

  return (
    <>
      {sidebarOpen ? (
          <ResizablePanel
            edge="right"
            defaultWidth={SIDEBAR_DEFAULT_WIDTH}
            minWidth={SIDEBAR_MIN_WIDTH}
            maxWidth={SIDEBAR_MAX_WIDTH}
            open={sidebarOpen}
            onCollapse={onToggleSidebar}
            storageKey="sciencebouk-sidebar-width"
            wrapperClassName="hidden lg:flex"
            className="studio-chrome flex flex-col border-r"
          >
            <div className="flex h-[72px] shrink-0 items-center justify-between gap-1 border-b border-[var(--studio-line)] px-3">
              <button onClick={onGoHome} className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg font-display text-[15px] font-extrabold tracking-tight text-slate-900 outline-none transition hover:text-ocean focus-visible:ring-2 focus-visible:ring-ocean dark:text-white" type="button" aria-label={`${SITE_NAME} home`}>
                <BrandMark className="h-7 w-7 shrink-0 text-ocean" />
                {SITE_NAME}
              </button>
              <div className="flex shrink-0 items-center">
                <Button variant="ghost" size="icon-sm" onClick={onToggleSidebar} className="h-11 w-11 rounded-lg text-slate-500" aria-label="Collapse sidebar">
                  <PanelLeftClose className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="shrink-0 px-4 pt-2">
              <EquationLibrarySearch inputRef={searchInputRef} searchQuery={searchQuery} onSearchChange={onSearchChange} onClearSearch={onClearSearch} />
              <div className="mb-2 flex items-center gap-1" role="group" aria-label="Filter equation library">
                <button
                  type="button"
                  aria-pressed={!showSavedOnly}
                  onClick={() => setShowSavedOnly(false)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    !showSavedOnly
                      ? "bg-ocean text-white"
                      : "text-[var(--studio-muted)] hover:bg-[var(--studio-surface-subtle)] hover:text-[var(--studio-ink)]"
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  aria-pressed={showSavedOnly}
                  onClick={() => setShowSavedOnly(true)}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    showSavedOnly
                      ? "bg-ocean text-white"
                      : "text-[var(--studio-muted)] hover:bg-[var(--studio-surface-subtle)] hover:text-[var(--studio-ink)]"
                  }`}
                >
                  <Star className={`h-3 w-3 ${showSavedOnly ? "fill-current" : ""}`} aria-hidden="true" />
                  Saved{favoriteIds.length > 0 ? ` (${favoriteIds.length})` : ""}
                </button>
              </div>
              {filteredEquations && <p className="pb-2 text-xs text-slate-500 dark:text-slate-400" role="status">{visibleEquations.length} {visibleEquations.length === 1 ? "equation" : "equations"} found</p>}
            </div>

            <ScrollArea className="min-h-0 flex-1 px-2">
              <div className="pb-4">
                {visibleEquations.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      {showSavedOnly ? "No saved equations yet" : "No matching equations"}
                    </p>
                    <p className="mt-2 text-sm text-slate-500">
                      {showSavedOnly ? "Star any equation to pin it here for quick review." : "Try an equation or scientist’s name."}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (showSavedOnly) setShowSavedOnly(false)
                        if (searchQuery) onClearSearch()
                      }}
                      className="mt-4 rounded-xl"
                    >
                      {showSavedOnly ? "Show all equations" : "Clear search"}
                    </Button>
                  </div>
                ) : filteredEquations || showSavedOnly ? (
                  <EquationList
                    equations={visibleEquations}
                    selectedId={selectedId}
                    progressByEquation={progressByEquation}
                    onSelectEquation={onSelectEquation}
                  />
                ) : (
                  <GroupedEquationList
                    equations={equations}
                    selectedId={selectedId}
                    progressByEquation={progressByEquation}
                    onSelectEquation={onSelectEquation}
                  />
                )}
              </div>
            </ScrollArea>

            <div className="border-t border-[var(--studio-line)] px-3 py-3">
              <button
                type="button"
                onClick={onOpenDashboard}
                aria-label="Open progress dashboard"
                className="mb-2.5 block w-full rounded-xl px-2 py-1.5 text-left transition hover:bg-[var(--studio-surface-subtle)]"
              >
                <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] text-[var(--studio-muted)]">
                  <span><span className="font-semibold text-[var(--studio-ink)]">{completedCount}/{total}</span> completed</span>
                  <span className="inline-flex items-center gap-0.5">
                    {totalTimeMinutes} min
                    <ChevronRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </div>
                <Progress value={completionPercent} className="h-1 bg-slate-200 dark:bg-slate-800" aria-label="Equation completion" aria-valuetext={completionLabel} />
              </button>
              <div className="px-1">
                <SidebarAccount
                  isAuthenticated={isAuthenticated}
                  isPro={isPro}
                  userEmail={userEmail}
                  userInitial={userInitial}
                  onOpenProfile={onOpenProfile}
                  onOpenAuth={onOpenAuth}
                  onOpenPro={onOpenPro}
                  onLogout={onLogout}
                />
              </div>
            </div>
          </ResizablePanel>
      ) : null}

      {!sidebarOpen && (
        <div className="studio-chrome hidden w-[64px] flex-shrink-0 flex-col items-center gap-2 border-r py-4 lg:flex">
          <Button variant="ghost" size="icon-sm" onClick={onGoHome} className="h-11 w-11 rounded-lg text-ocean" aria-label={`${SITE_NAME} home`}>
            <BrandMark className="h-7 w-7" />
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={onToggleSidebar} className="h-11 w-11 rounded-xl text-[var(--studio-muted)]" aria-label="Open sidebar">
            <PanelLeftOpen className="h-4 w-4" />
          </Button>
          {onOpenDashboard && (
            <Button variant="ghost" size="icon-sm" onClick={onOpenDashboard} className="h-11 w-11 rounded-xl text-[var(--studio-muted)]" aria-label="Open progress dashboard" title="Progress dashboard">
              <BarChart3 className="h-4 w-4" />
            </Button>
          )}
          <Button variant="ghost" size="icon-sm" onClick={isAuthenticated ? onOpenProfile : onOpenAuth} className="mt-auto h-11 w-11 rounded-xl text-[var(--studio-muted)]" aria-label={isAuthenticated ? "Open profile" : "Sign in"}>
            <User className="h-4 w-4" />
          </Button>
        </div>
      )}

      {drawerOpen && (
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <EquationBrowserDrawer
              open={drawerOpen}
              equations={equations}
              filteredEquations={filteredEquations}
              selectedId={selectedId}
              completedCount={completedCount}
              total={total}
              totalTimeMinutes={totalTimeMinutes}
              progressByEquation={progressByEquation}
              prevEquation={prevEquation}
              nextEquation={nextEquation}
              searchQuery={searchQuery}
              dark={dark}
              searchInputRef={drawerSearchInputRef}
              focusSearchOnOpen={focusDrawerSearch}
              isAuthenticated={isAuthenticated}
              isPro={isPro}
              userEmail={userEmail}
              userInitial={userInitial}
              onOpenChange={onOpenDrawer}
              onSelectEquation={onSelectEquation}
              onSearchChange={onSearchChange}
              onClearSearch={onClearSearch}
              onGoHome={onGoHome}
              onToggleTheme={onToggleTheme}
              onOpenProfile={onOpenProfile}
              onOpenAuth={onOpenAuth}
              onOpenPro={onOpenPro}
              onLogout={onLogout}
            />
          </Suspense>
        </ErrorBoundary>
      )}
    </>
  )
}

export const EquationBrowserSidebar = memo(EquationBrowserSidebarComponent)
