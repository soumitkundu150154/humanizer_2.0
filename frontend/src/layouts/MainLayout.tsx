import { type Dispatch, type SetStateAction, useCallback, useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { AppHeader } from '../components/layout/AppHeader'
import { AppSidebar } from '../components/layout/AppSidebar'
import { CursorGlow } from '../components/ui/CursorGlow'
import { useHealthCheck } from '../hooks/useHealthCheck'
import { useHumanize } from '../hooks/useHumanize'
import { useMeaningMatch } from '../hooks/useMeaningMatch'
import { useTheme } from '../hooks/useTheme'
import {
  type UseWorkflowPipelineResult,
  useWorkflowPipeline,
} from '../hooks/useWorkflowPipeline'
import type { ApiConnectionStatus } from '../types/health'
import type {
  HumanizeIntensity,
  HumanizeRequest,
  HumanizeResponse,
  MeaningMatchRequest,
  MeaningMatchResponse,
  ResultTab,
  RewriteMode,
  ShortenLevel,
  ShortenRequest,
  WritingStyle,
} from '../types/humanizer'

export interface WorkspaceDraftState {
  text: string
  mode: RewriteMode
  style: WritingStyle
  intensity: HumanizeIntensity
  shortenLevel: ShortenLevel
  compareMeaning: boolean
  preserveMeaning: boolean
  preserveCitations: boolean
  includeAnalysis: boolean
  includeAlternatives: boolean
  alternativeCount: number
  resultTab: ResultTab
  selectedVersionIdx: number
  editableOutput: string
}

export interface MeaningMatcherDraftState {
  textA: string
  textB: string
  preserveCitations: boolean
}

const DEFAULT_WORKSPACE_STATE: WorkspaceDraftState = {
  text: '',
  mode: 'humanize',
  style: 'professional',
  intensity: 'moderate',
  shortenLevel: 'moderate',
  compareMeaning: true,
  preserveMeaning: true,
  preserveCitations: true,
  includeAnalysis: false,
  includeAlternatives: false,
  alternativeCount: 1,
  resultTab: 'result',
  selectedVersionIdx: -1,
  editableOutput: '',
}

const DEFAULT_MATCHER_STATE: MeaningMatcherDraftState = {
  textA: '',
  textB: '',
  preserveCitations: true,
}

export interface WorkspaceOutletContext {
  resetKey: number
  apiStatus: ApiConnectionStatus | null
  apiCheckError: string | null
  apiChecking: boolean
  onRefreshApiStatus: () => void
  workspace: WorkspaceDraftState
  setWorkspace: Dispatch<SetStateAction<WorkspaceDraftState>>
  humanize: {
    result: HumanizeResponse | null
    lastIntensity: HumanizeIntensity | null
    isLoading: boolean
    error: ReturnType<typeof useHumanize>['error']
    announcement: string
    submit: (request: HumanizeRequest) => Promise<HumanizeResponse | null>
    submitShorten: (request: ShortenRequest) => Promise<HumanizeResponse | null>
    reset: () => void
    clearError: () => void
  }
  matcher: MeaningMatcherDraftState
  setMatcher: Dispatch<SetStateAction<MeaningMatcherDraftState>>
  meaningMatch: {
    result: MeaningMatchResponse | null
    isLoading: boolean
    error: ReturnType<typeof useMeaningMatch>['error']
    announcement: string
    compare: (request: MeaningMatchRequest) => Promise<MeaningMatchResponse | null>
    setPreloadedResult: (preloaded: MeaningMatchResponse | null) => void
    reset: () => void
    clearError: () => void
  }
  workflowPipeline: UseWorkflowPipelineResult
  openInMeaningMatcher: (payload: {
    textA: string
    textB: string
    preloadedResult?: MeaningMatchResponse | null
  }) => void
}

export function MainLayout() {
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false)
  const [resetKey, setResetKey] = useState<number>(0)
  const { theme, toggleTheme } = useTheme('dark')
  const {
    data: apiStatus,
    error: apiCheckError,
    isLoading: apiChecking,
    refresh: refreshApiStatus,
  } = useHealthCheck()

  const [workspace, setWorkspace] = useState<WorkspaceDraftState>(
    DEFAULT_WORKSPACE_STATE,
  )
  const [matcher, setMatcher] = useState<MeaningMatcherDraftState>(
    DEFAULT_MATCHER_STATE,
  )

  const humanizeHook = useHumanize()
  const meaningMatchHook = useMeaningMatch()
  const workflowPipeline = useWorkflowPipeline()
  const { reset: resetWorkflowHook } = workflowPipeline
  const {
    submit: submitHumanize,
    submitShorten,
    reset: resetHumanizeHook,
  } = humanizeHook
  const {
    clearError: clearMeaningError,
    setPreloadedResult: setPreloadedMeaningResult,
  } = meaningMatchHook

  const submitHumanizeWithSync = useCallback(
    async (request: HumanizeRequest): Promise<HumanizeResponse | null> => {
      const response = await submitHumanize(request)
      if (response) {
        setWorkspace((prev) => ({
          ...prev,
          selectedVersionIdx: -1,
          editableOutput: response.rewritten_text,
          resultTab: 'result',
        }))
      }
      return response
    },
    [submitHumanize],
  )

  const submitShortenWithSync = useCallback(
    async (request: ShortenRequest): Promise<HumanizeResponse | null> => {
      const response = await submitShorten(request)
      if (response) {
        setWorkspace((prev) => ({
          ...prev,
          selectedVersionIdx: -1,
          editableOutput: response.rewritten_text,
          resultTab: 'result',
        }))
      }
      return response
    },
    [submitShorten],
  )

  const resetWorkspace = useCallback(() => {
    resetHumanizeHook()
    setWorkspace((prev) => ({
      ...prev,
      selectedVersionIdx: -1,
      editableOutput: '',
      resultTab: 'result',
    }))
  }, [resetHumanizeHook])

  const handleNewWriting = () => {
    resetHumanizeHook()
    resetWorkflowHook()
    setWorkspace(DEFAULT_WORKSPACE_STATE)
    setResetKey((prev) => prev + 1)
    navigate('/')
  }

  const openInMeaningMatcher = useCallback(
    (payload: {
      textA: string
      textB: string
      preloadedResult?: MeaningMatchResponse | null
    }) => {
      clearMeaningError()
      setPreloadedMeaningResult(payload.preloadedResult ?? null)
      setMatcher((prev) => ({
        ...prev,
        textA: payload.textA,
        textB: payload.textB,
      }))
      navigate('/meaning-matcher')
    },
    [clearMeaningError, setPreloadedMeaningResult, navigate],
  )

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
                workspace,
                setWorkspace,
                humanize: {
                  result: humanizeHook.result,
                  lastIntensity: humanizeHook.lastIntensity,
                  isLoading: humanizeHook.isLoading,
                  error: humanizeHook.error,
                  announcement: humanizeHook.announcement,
                  submit: submitHumanizeWithSync,
                  submitShorten: submitShortenWithSync,
                  reset: resetWorkspace,
                  clearError: humanizeHook.clearError,
                },
                matcher,
                setMatcher,
                meaningMatch: meaningMatchHook,
                workflowPipeline,
                openInMeaningMatcher,
              } satisfies WorkspaceOutletContext
            }
          />
        </main>
      </div>
    </div>
  )
}
