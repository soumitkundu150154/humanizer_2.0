import { Menu, Moon, Sun } from 'lucide-react'
import type { ThemeMode } from '../../hooks/useTheme'
import type { HealthStatus } from '../../types/health'
import { joinClasses } from '../../utils/cn'

interface AppHeaderProps {
  onOpenSidebar: () => void
  theme: ThemeMode
  onToggleTheme: () => void
  healthData: HealthStatus | null
  healthLoading: boolean
}

export function AppHeader({
  onOpenSidebar,
  theme,
  onToggleTheme,
  healthData,
  healthLoading,
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
      <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open navigation menu"
            className="rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2.5">
            <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Writing Workspace
            </span>
            <span className="hidden text-xs text-zinc-400 sm:inline">·</span>
            <span className="hidden text-xs text-zinc-500 dark:text-zinc-400 sm:inline">
              Write naturally. Sound like yourself.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={joinClasses(
              'hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:inline-flex',
              healthLoading
                ? 'border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400'
                : healthData
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300',
            )}
          >
            <span
              className={joinClasses(
                'h-1.5 w-1.5 rounded-full',
                healthLoading
                  ? 'bg-zinc-400'
                  : healthData
                    ? 'bg-emerald-600 dark:bg-emerald-400'
                    : 'bg-amber-600 dark:bg-amber-400',
              )}
              aria-hidden="true"
            />
            {healthLoading
              ? 'Checking API'
              : healthData
                ? 'API Ready'
                : 'API Offline'}
          </span>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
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
