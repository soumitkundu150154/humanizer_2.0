import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { AppHeader } from '../components/layout/AppHeader'
import { AppSidebar } from '../components/layout/AppSidebar'
import { useHealthCheck } from '../hooks/useHealthCheck'
import { useTheme } from '../hooks/useTheme'

export interface WorkspaceOutletContext {
  resetKey: number
}

export function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false)
  const [resetKey, setResetKey] = useState<number>(0)
  const { theme, toggleTheme } = useTheme('light')
  const { data: healthData, error: healthError, isLoading: healthLoading, refresh } =
    useHealthCheck()

  const handleNewWriting = () => {
    setResetKey((prev) => prev + 1)
  }

  return (
    <div className="flex min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <AppSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewWriting={handleNewWriting}
        healthData={healthData}
        healthError={healthError}
        healthLoading={healthLoading}
        onRefreshHealth={refresh}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          onOpenSidebar={() => setSidebarOpen(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
          healthData={healthData}
          healthLoading={healthLoading}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet context={{ resetKey } satisfies WorkspaceOutletContext} />
        </main>
      </div>
    </div>
  )
}
