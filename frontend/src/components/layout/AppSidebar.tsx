import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Feather,
  FilePlus2,
  PenLine,
  RefreshCw,
  Scale,
  ServerOff,
  Settings,
  X,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import type { ApiConnectionStatus } from '../../types/health'
import { joinClasses } from '../../utils/cn'

interface AppSidebarProps {
  isOpen: boolean
  onClose: () => void
  onNewWriting: () => void
  apiStatus: ApiConnectionStatus | null
  apiCheckError: string | null
  apiChecking: boolean
  onRefreshApiStatus: () => void
}

export function AppSidebar({
  isOpen,
  onClose,
  onNewWriting,
  apiStatus,
  apiCheckError,
  apiChecking,
  onRefreshApiStatus,
}: AppSidebarProps) {
  const isConnected = Boolean(apiStatus?.api_connected)
  const hasApiError = Boolean(apiStatus && !apiStatus.api_connected)
  const errorText = apiCheckError ?? apiStatus?.error_message ?? null

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-zinc-950/40 backdrop-blur-xs transition-opacity lg:hidden"
          aria-hidden="true"
          onClick={onClose}
        />
      )}

      <aside
        aria-label="Primary sidebar"
        className={joinClasses(
          'liquid-glass-chrome fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-zinc-200/75 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] dark:border-white/8',
          'lg:static lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center justify-between border-b border-zinc-200/75 px-4 py-4 dark:border-white/8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-500 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_16px_-4px_rgba(99,102,241,0.55)]">
              <Feather className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold tracking-[-0.015em] text-zinc-900 dark:text-zinc-100">
                Humanly AI
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Write naturally. Sound like yourself.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="spring-press rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-900/5 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/8 dark:hover:text-zinc-100 lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-3">
          <button
            type="button"
            onClick={() => {
              onNewWriting()
              onClose()
            }}
            className="spring-press flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200/90 bg-white/85 px-3 py-2 text-sm font-medium text-zinc-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(15,23,42,0.05)] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-white/10 dark:bg-zinc-900/80 dark:text-zinc-100 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] dark:hover:bg-zinc-800/85"
          >
            <FilePlus2
              className="h-4 w-4 text-indigo-600 dark:text-indigo-400"
              aria-hidden="true"
            />
            New writing
          </button>
        </div>

        <nav aria-label="Workspace navigation" className="flex-1 space-y-1 px-3 py-2">
          <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            Workspace
          </p>

          <NavLink
            to="/"
            end
            onClick={onClose}
            className={({ isActive }) =>
              joinClasses(
                'spring-press flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium',
                isActive
                  ? 'border border-indigo-200/70 bg-indigo-50/80 text-indigo-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] dark:border-indigo-400/20 dark:bg-indigo-500/15 dark:text-indigo-300 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                  : 'text-zinc-700 hover:bg-zinc-900/5 dark:text-zinc-300 dark:hover:bg-white/5',
              )
            }
          >
            <PenLine className="h-4 w-4" aria-hidden="true" />
            <span>Writing workspace</span>
          </NavLink>

          <NavLink
            to="/meaning-matcher"
            onClick={onClose}
            className={({ isActive }) =>
              joinClasses(
                'spring-press flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium',
                isActive
                  ? 'border border-indigo-200/70 bg-indigo-50/80 text-indigo-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] dark:border-indigo-400/20 dark:bg-indigo-500/15 dark:text-indigo-300 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                  : 'text-zinc-700 hover:bg-zinc-900/5 dark:text-zinc-300 dark:hover:bg-white/5',
              )
            }
          >
            <Scale className="h-4 w-4" aria-hidden="true" />
            <span>Meaning Matcher</span>
          </NavLink>

          <div
            aria-disabled="true"
            title="Document history will arrive in a future milestone"
            className="flex cursor-not-allowed items-center justify-between rounded-xl px-3 py-2 text-sm text-zinc-400 dark:text-zinc-600"
          >
            <span className="flex items-center gap-2.5">
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>History</span>
            </span>
            <span className="rounded-md bg-zinc-200/70 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800/80 dark:text-zinc-500">
              Upcoming
            </span>
          </div>

          <div
            aria-disabled="true"
            title="Account preferences will arrive in a future milestone"
            className="flex cursor-not-allowed items-center justify-between rounded-xl px-3 py-2 text-sm text-zinc-400 dark:text-zinc-600"
          >
            <span className="flex items-center gap-2.5">
              <Settings className="h-4 w-4" aria-hidden="true" />
              <span>Preferences</span>
            </span>
            <span className="rounded-md bg-zinc-200/70 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800/80 dark:text-zinc-500">
              Upcoming
            </span>
          </div>
        </nav>

        <div className="border-t border-zinc-200/75 p-3 dark:border-white/8">
          <div className="liquid-glass-subtle widget-hover space-y-2 rounded-xl p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                API Connection
              </span>
              <button
                type="button"
                onClick={onRefreshApiStatus}
                disabled={apiChecking}
                aria-label="Refresh API key and check connection"
                className="spring-press inline-flex items-center gap-1 rounded-lg border border-zinc-200/80 bg-white/80 px-2 py-0.5 text-[11px] font-medium text-zinc-700 hover:bg-white disabled:opacity-50 dark:border-white/10 dark:bg-zinc-800/80 dark:text-zinc-300 dark:hover:bg-zinc-700"
              >
                <RefreshCw
                  className={joinClasses('h-3 w-3', apiChecking && 'animate-spin')}
                  aria-hidden="true"
                />
                <span>{apiChecking ? 'Checking' : 'Refresh'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs">
              {apiChecking ? (
                <span className="text-zinc-500 dark:text-zinc-400">
                  Verifying API key...
                </span>
              ) : isConnected ? (
                <>
                  <CheckCircle2
                    className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium text-emerald-700 dark:text-emerald-300">
                    Connected ({apiStatus?.provider})
                  </span>
                </>
              ) : hasApiError ? (
                <>
                  <AlertTriangle
                    className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400"
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium text-rose-700 dark:text-rose-300">
                    API Error ({apiStatus?.error_code ?? 'failed'})
                  </span>
                </>
              ) : (
                <>
                  <ServerOff
                    className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium text-amber-700 dark:text-amber-300">
                    Backend offline
                  </span>
                </>
              )}
            </div>

            {apiStatus && (
              <p className="truncate font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                {apiStatus.model}
              </p>
            )}

            {!apiChecking && errorText && (
              <p className="rounded-lg border border-rose-200/70 bg-rose-50/80 px-2 py-1.5 text-[11px] leading-snug text-rose-800 dark:border-rose-800/50 dark:bg-rose-950/50 dark:text-rose-200">
                {errorText}
              </p>
            )}
          </div>
        </div>
      </aside>
    </>
  )
}
