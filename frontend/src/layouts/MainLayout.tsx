import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { AppHeader } from '../components/layout/AppHeader'
import { AppSidebar } from '../components/layout/AppSidebar'
import { CursorGlow } from '../components/ui/CursorGlow'
import { useHealthCheck } from '../hooks/useHealthCheck'
import { useTheme } from '../hooks/useTheme'
import type { ApiConnectionStatus } from '../types/health'

export interface WorkspaceOutletContext {
  resetKey: number
  apiStatus: ApiConnectionStatus | null
  apiCheckError: string | null
  apiChecking: boolean
  onRefreshApiStatus: () => void
}

export function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false)
  const [resetKey, setResetKey] = useState<number>(0)
  const { theme, toggleTheme } = useTheme('dark')
  const {
    data: apiStatus,
    error: apiCheckError,
    isLoading: apiChecking,
    refresh: refreshApiStatus,
  } = useHealthCheck()

  const handleNewWriting = () => {
    setResetKey((prev) => prev + 1)
  }

  return (
    <div className="workspace-backdrop relative flex min-h-screen text-zinc-900 transition-colors duration-300 dark:text-slate-100">
      {/* Ambient floating color orbs refracted by liquid glass surfaces */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="animate-aurora-slow absolute -top-28 -left-24 h-96 w-96 rounded-full bg-indigo-500/18 blur-3xl dark:bg-indigo-500/24" />
        <div className="animate-aurora-slower absolute top-1/4 -right-24 h-88 w-88 rounded-full bg-cyan-400/15 blur-3xl dark:bg-cyan-500/18" />
        <div className="animate-aurora-slow absolute -bottom-28 left-1/3 h-96 w-96 rounded-full bg-violet-500/14 blur-3xl dark:bg-fuchsia-500/16" />
      </div>

      <CursorGlow />

      <AppSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewWriting={handleNewWriting}
        apiStatus={apiStatus}
        apiCheckError={apiCheckError}
        apiChecking={apiChecking}
        onRefreshApiStatus={refreshApiStatus}
      />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <AppHeader
          onOpenSidebar={() => setSidebarOpen(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
          apiStatus={apiStatus}
          apiCheckError={apiCheckError}
          apiChecking={apiChecking}
          onRefreshApiStatus={refreshApiStatus}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet
            context={
              {
                resetKey,
                apiStatus,
                apiCheckError,
                apiChecking,
                onRefreshApiStatus: refreshApiStatus,
              } satisfies WorkspaceOutletContext
            }
          />
        </main>
      </div>
    </div>
  )
}
