import { Menu, Moon, RefreshCw, Sun } from 'lucide-react'
import type { ThemeMode } from '../../hooks/useTheme'
import type { ApiConnectionStatus } from '../../types/health'
import { joinClasses } from '../../utils/cn'

interface AppHeaderProps {
  onOpenSidebar: () => void
  theme: ThemeMode
  onToggleTheme: () => void
  apiStatus: ApiConnectionStatus | null
  apiCheckError: string | null
  apiChecking: boolean
  onRefreshApiStatus: () => void
}

export function AppHeader({
  onOpenSidebar,
  theme,
  onToggleTheme,
  apiStatus,
  apiCheckError,
  apiChecking,
  onRefreshApiStatus,
}: AppHeaderProps) {
  const isConnected = Boolean(apiStatus?.api_connected)
  const hasApiError = Boolean(apiStatus && !apiStatus.api_connected)

  return (
    <header className="liquid-glass-chrome sticky top-0 z-30 border-b border-zinc-200/75 dark:border-white/8">
      <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open navigation menu"
            className="spring-press rounded-xl p-1.5 text-zinc-600 hover:bg-zinc-900/5 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:text-zinc-400 dark:hover:bg-white/8 dark:hover:text-zinc-100 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2.5">
            <span className="text-sm font-semibold tracking-[-0.015em] text-zinc-900 dark:text-zinc-100">
              Writing Workspace
            </span>
            <span className="hidden text-xs text-zinc-400 dark:text-zinc-600 sm:inline">
              ·
            </span>
            <span className="hidden text-xs text-zinc-500 dark:text-zinc-400 sm:inline">
              Write naturally. Sound like yourself.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span
              title={
                apiCheckError ??
                apiStatus?.error_message ??
                (isConnected
                  ? `Connected to ${apiStatus?.provider} (${apiStatus?.model})`
                  : undefined)
              }
              className={joinClasses(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-md transition-colors',
                apiChecking
                  ? 'border-zinc-200/80 bg-white/60 text-zinc-600 dark:border-white/10 dark:bg-zinc-900/60 dark:text-zinc-400'
                  : isConnected
                    ? 'border-emerald-200/90 bg-emerald-50/80 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/45 dark:text-emerald-300'
                    : hasApiError
                      ? 'border-rose-200/90 bg-rose-50/80 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/45 dark:text-rose-300'
                      : 'border-amber-200/90 bg-amber-50/80 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-300',
              )}
            >
              <span
                className={joinClasses(
                  'h-1.5 w-1.5 rounded-full',
                  apiChecking
                    ? 'bg-zinc-400'
                    : isConnected
                      ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.65)] dark:bg-emerald-400'
                      : hasApiError
                        ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.55)] dark:bg-rose-400'
                        : 'bg-amber-500 dark:bg-amber-400',
                )}
                aria-hidden="true"
              />
              {apiChecking
                ? 'Checking API'
                : isConnected
                  ? 'API Connected'
                  : hasApiError
                    ? 'API Key Error'
                    : 'API Offline'}
            </span>

            <button
              type="button"
              onClick={onRefreshApiStatus}
              disabled={apiChecking}
              title="Refresh API key and test connection"
              aria-label="Refresh API key and test connection"
              className="spring-press inline-flex items-center gap-1 rounded-xl border border-zinc-200/90 bg-white/75 px-2.5 py-1 text-[11px] font-medium text-zinc-700 shadow-2xs backdrop-blur-md hover:bg-white focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-50 dark:border-white/10 dark:bg-zinc-900/70 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <RefreshCw
                className={joinClasses('h-3 w-3', apiChecking && 'animate-spin')}
                aria-hidden="true"
              />
              <span className="hidden md:inline">Refresh API</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'
            }
            className="spring-press inline-flex items-center gap-1.5 rounded-xl border border-zinc-200/90 bg-white/75 px-2.5 py-1.5 text-xs font-medium text-zinc-700 shadow-2xs backdrop-blur-md hover:bg-white focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-white/10 dark:bg-zinc-900/70 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {theme === 'light' ? (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Dark</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Light</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
