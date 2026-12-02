import {
  CheckCircle2,
  Clock,
  Feather,
  FilePlus2,
  PenLine,
  RefreshCw,
  ServerOff,
  Settings,
  X,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import type { HealthStatus } from '../../types/health'
import { joinClasses } from '../../utils/cn'

interface AppSidebarProps {
  isOpen: boolean
  onClose: () => void
  onNewWriting: () => void
  healthData: HealthStatus | null
  healthError: string | null
  healthLoading: boolean
  onRefreshHealth: () => void
}

export function AppSidebar({
  isOpen,
  onClose,
  onNewWriting,
  healthData,
  healthError,
  healthLoading,
  onRefreshHealth,
}: AppSidebarProps) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-zinc-950/50 backdrop-blur-[1px] lg:hidden"
          aria-hidden="true"
          onClick={onClose}
        />
      )}

      <aside
        aria-label="Primary sidebar"
        className={joinClasses(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-zinc-200 bg-zinc-50 transition-transform duration-200 dark:border-zinc-800 dark:bg-zinc-950',
          'lg:static lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-4 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white dark:bg-indigo-500">
              <Feather className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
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
            className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 lg:hidden"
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
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-800 shadow-2xs transition hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            <FilePlus2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            New writing
          </button>
        </div>

        <nav aria-label="Workspace navigation" className="flex-1 space-y-1 px-3 py-2">
          <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            Workspace
          </p>

          <NavLink
            to="/"
            onClick={onClose}
            className={({ isActive }) =>
              joinClasses(
                'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition',
                isActive
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'text-zinc-700 hover:bg-zinc-200/60 dark:text-zinc-300 dark:hover:bg-zinc-900',
              )
            }
          >
            <PenLine className="h-4 w-4" aria-hidden="true" />
            <span>Writing workspace</span>
          </NavLink>

          <div
            aria-disabled="true"
            title="Document history will arrive in a future milestone"
            className="flex cursor-not-allowed items-center justify-between rounded-lg px-2.5 py-2 text-sm text-zinc-400 dark:text-zinc-600"
          >
            <span className="flex items-center gap-2.5">
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>History</span>
            </span>
            <span className="rounded bg-zinc-200/70 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-500">
              Upcoming
            </span>
          </div>

          <div
            aria-disabled="true"
            title="Account preferences will arrive in a future milestone"
            className="flex cursor-not-allowed items-center justify-between rounded-lg px-2.5 py-2 text-sm text-zinc-400 dark:text-zinc-600"
          >
            <span className="flex items-center gap-2.5">
              <Settings className="h-4 w-4" aria-hidden="true" />
              <span>Preferences</span>
            </span>
            <span className="rounded bg-zinc-200/70 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-500">
              Upcoming
            </span>
          </div>
        </nav>

        <div className="border-t border-zinc-200 p-3 dark:border-zinc-800">
          <div className="rounded-lg border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                API Connection
              </span>
              <button
                type="button"
                onClick={onRefreshHealth}
                disabled={healthLoading}
                aria-label="Refresh backend connection status"
                className="rounded p-1 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-800 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              >
                <RefreshCw
                  className={joinClasses('h-3 w-3', healthLoading && 'animate-spin')}
                  aria-hidden="true"
                />
              </button>
            </div>

            <div className="mt-1.5 flex items-center gap-2 text-xs">
              {healthLoading ? (
                <span className="text-zinc-500 dark:text-zinc-400">
                  Checking API...
                </span>
              ) : healthData ? (
                <>
                  <CheckCircle2
                    className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium text-emerald-700 dark:text-emerald-300">
                    Connected · {healthData.status}
                  </span>
                </>
              ) : (
                <>
                  <ServerOff
                    className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                    aria-hidden="true"
                  />
                  <span
                    className="truncate font-medium text-amber-700 dark:text-amber-300"
                    title={healthError ?? 'Backend offline'}
                  >
                    Backend offline
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
