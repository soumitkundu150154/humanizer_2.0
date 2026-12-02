import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { AppHeader } from '../components/layout/AppHeader'
import { AppSidebar } from '../components/layout/AppSidebar'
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
  const { theme, toggleTheme } = useTheme('light')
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
    <div className="workspace-backdrop flex min-h-screen text-zinc-900 transition-colors duration-300 dark:text-zinc-100">
      <AppSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewWriting={handleNewWriting}
        apiStatus={apiStatus}
        apiCheckError={apiCheckError}
        apiChecking={apiChecking}
        onRefreshApiStatus={refreshApiStatus}
      />

      <div className="flex min-w-0 flex-1 flex-col">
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
