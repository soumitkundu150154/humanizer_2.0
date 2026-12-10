import {
  AlertCircle,
  Minimize2,
  RefreshCw,
  ServerOff,
  Sparkles,
  Workflow,
} from 'lucide-react'
import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { AdvancedOptions } from '../components/editor/AdvancedOptions'
import { WritingControls } from '../components/editor/WritingControls'
import { WritingEditor } from '../components/editor/WritingEditor'
import { ResultPanel } from '../components/results/ResultPanel'
import { WorkflowPipelinePanel } from '../components/results/WorkflowPipelinePanel'
import { Button } from '../components/ui/Button'
import { StatusMessage } from '../components/ui/StatusMessage'
import type { WorkspaceOutletContext } from '../layouts/MainLayout'
import type { RewriteMode } from '../types/humanizer'
import { joinClasses } from '../utils/cn'
import { MAX_INPUT_CHARACTERS } from '../utils/writingOptions'

function getLoadingHint(
  mode: RewriteMode,
  compareMeaning: boolean,
  includeAnalysis: boolean,
  includeAlternatives: boolean,
): string {
  if (mode === 'workflow') {
    return 'Running 4-step workflow: Compress -> Compare Original -> Humanize -> Compare Original...'
  }
  if (mode === 'shorten') {
    return compareMeaning
      ? 'Shortening text with AI and verifying meaning preservation via Meaning Matcher...'
      : 'Condensing draft into a shorter, cleaner version...'
  }
  if (includeAnalysis && includeAlternatives) {
    return 'Running writing analysis, rewriting draft, evaluating quality, and generating alternatives...'
  }
  if (includeAnalysis) {
    return 'Analyzing draft, rewriting text, and running isolated quality evaluation...'
  }
  if (includeAlternatives) {
    return 'Rewriting draft and generating distinct alternative phrasings...'
  }
  return 'Refining flow, clarity, and natural expression...'
}

function WorkspaceContent() {
  const {
    apiStatus,
    apiCheckError,
    apiChecking,
    onRefreshApiStatus,
    workspace,
    setWorkspace,
    humanize,
    workflowPipeline,
    openInMeaningMatcher,
  } = useOutletContext<WorkspaceOutletContext>()

  const {
    text,
    mode,
    style,
    intensity,
    shortenLevel,
    compareMeaning,
    preserveMeaning,
    preserveCitations,
    includeAnalysis,
    includeAlternatives,
    alternativeCount,
    resultTab,
    selectedVersionIdx,
    editableOutput,
  } = workspace

  const [validationError, setValidationError] = useState<string | null>(null)

  const {
    result,
    lastIntensity,
    isLoading,
    error,
    announcement,
    submit,
    submitShorten,
    reset,
    clearError,
  } = humanize

  const trimmedLength = text.trim().length
  const isEmptyOrWhitespace = trimmedLength === 0
  const isOverLimit = trimmedLength > MAX_INPUT_CHARACTERS
  const isBusy = isLoading || Boolean(workflowPipeline.pipeline?.isRunning)
  const canSubmit = !isEmptyOrWhitespace && !isOverLimit && !isBusy

  const showApiProblemBanner =
    !apiChecking &&
    (apiCheckError !== null || (apiStatus !== null && !apiStatus.api_connected))

  const handleTextChange = (nextValue: string) => {
    setWorkspace((prev) => ({ ...prev, text: nextValue }))
    if (validationError) {
      setValidationError(null)
    }
  }

  const handleClearEditor = () => {
    setWorkspace((prev) => ({ ...prev, text: '' }))
    setValidationError(null)
  }

  const runHumanize = async () => {
    if (isEmptyOrWhitespace) {
      setValidationError('Please enter or paste some text before submitting.')
      return
    }
    if (isOverLimit) {
      setValidationError(
        `Input exceeds the ${MAX_INPUT_CHARACTERS.toLocaleString()}-character maximum.`,
      )
      return
    }

    setValidationError(null)
    if (mode === 'workflow') {
      await workflowPipeline.run({
        text,
        style,
        shorten_level: shortenLevel,
        intensity,
        preserve_meaning: preserveMeaning,
        preserve_citations: preserveCitations,
      })
      return
    }
    if (mode === 'shorten') {
      await submitShorten({
        text,
        style,
        shorten_level: shortenLevel,
        preserve_meaning: preserveMeaning,
        preserve_citations: preserveCitations,
        compare_meaning: compareMeaning,
      })
      return
    }

    await submit({
      text,
      style,
      intensity,
      preserve_meaning: preserveMeaning,
      preserve_citations: preserveCitations,
      include_analysis: includeAnalysis,
      include_alternatives: includeAlternatives,
      alternative_count: alternativeCount,
    })
  }

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void runHumanize()
  }

  return (
    <div className="animate-spring-enter space-y-6">
      {/* Screen reader status announcements */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {mode === 'workflow' ? workflowPipeline.announcement : announcement}
      </div>

      {/* Welcome & Intro */}
      <section className="space-y-1.5">
        <h1 className="bg-gradient-to-r from-indigo-700 via-violet-700 to-cyan-700 bg-clip-text text-2xl font-semibold tracking-[-0.02em] text-transparent dark:from-indigo-200 dark:via-violet-200 dark:to-cyan-200 sm:text-[26px]">
          Refine your writing naturally
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-slate-300/80">
          Improve clarity, sentence flow, and tone for your audience while
          preserving your original meaning, facts, and citations.
        </p>
      </section>

      {/* API Connection & Key Diagnostic Banner */}
      {showApiProblemBanner && (
        <div
          role="alert"
          className="animate-spring-enter flex flex-col justify-between gap-3 rounded-2xl border border-rose-200/90 bg-rose-50/85 p-4 text-sm text-rose-900 backdrop-blur-md shadow-xs dark:border-rose-800/60 dark:bg-rose-950/45 dark:text-rose-200 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            {apiCheckError ? (
              <ServerOff
                className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400"
                aria-hidden="true"
              />
            )}

            <div className="space-y-1">
              <p className="font-semibold">
                {apiCheckError
                  ? 'Backend API Server Unreachable'
                  : apiStatus?.error_code === 'api_not_configured'
                    ? 'Groq API Key Not Configured'
                    : 'Groq API Connection Error'}
              </p>
              <p className="text-xs leading-relaxed opacity-90">
                {apiCheckError ??
                  apiStatus?.error_message ??
                  'Unable to verify API connectivity.'}
              </p>
              {apiStatus && (
                <p className="font-mono text-[11px] opacity-80">
                  Provider: {apiStatus.provider} · Model: {apiStatus.model}
                  {apiStatus.error_code ? ` · Error: ${apiStatus.error_code}` : ''}
                </p>
              )}
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={onRefreshApiStatus}
            disabled={apiChecking}
            className="shrink-0"
          >
            <RefreshCw
              className={joinClasses('h-3.5 w-3.5', apiChecking && 'animate-spin')}
              aria-hidden="true"
            />
            Refresh API Key
          </Button>
        </div>
      )}

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <form
          onSubmit={handleFormSubmit}
          noValidate
          className="space-y-4 xl:col-span-6"
        >
          <WritingEditor
            value={text}
            onChange={handleTextChange}
            onClear={handleClearEditor}
            onQuickSubmit={() => {
              if (canSubmit) {
                void runHumanize()
              }
            }}
            disabled={isBusy}
          />

          <WritingControls
            mode={mode}
            onModeChange={(nextMode) =>
              setWorkspace((prev) => ({ ...prev, mode: nextMode }))
            }
            style={style}
            onStyleChange={(nextStyle) =>
              setWorkspace((prev) => ({ ...prev, style: nextStyle }))
            }
            intensity={intensity}
            onIntensityChange={(nextIntensity) =>
              setWorkspace((prev) => ({ ...prev, intensity: nextIntensity }))
            }
            shortenLevel={shortenLevel}
            onShortenLevelChange={(nextLevel) =>
              setWorkspace((prev) => ({ ...prev, shortenLevel: nextLevel }))
            }
            compareMeaning={compareMeaning}
            onCompareMeaningChange={(checked) =>
              setWorkspace((prev) => ({ ...prev, compareMeaning: checked }))
            }
            preserveMeaning={preserveMeaning}
            onPreserveMeaningChange={(checked) =>
              setWorkspace((prev) => ({ ...prev, preserveMeaning: checked }))
            }
            preserveCitations={preserveCitations}
            onPreserveCitationsChange={(checked) =>
              setWorkspace((prev) => ({ ...prev, preserveCitations: checked }))
            }
            disabled={isBusy}
          />

          {mode === 'humanize' && (
            <AdvancedOptions
              includeAnalysis={includeAnalysis}
              onIncludeAnalysisChange={(checked) =>
                setWorkspace((prev) => ({ ...prev, includeAnalysis: checked }))
              }
              includeAlternatives={includeAlternatives}
              onIncludeAlternativesChange={(checked) =>
                setWorkspace((prev) => ({
                  ...prev,
                  includeAlternatives: checked,
                }))
              }
              alternativeCount={alternativeCount}
              onAlternativeCountChange={(count) =>
                setWorkspace((prev) => ({ ...prev, alternativeCount: count }))
              }
              disabled={isBusy}
            />
          )}

          {validationError && (
            <StatusMessage
              variant="warning"
              title="Cannot submit draft"
              message={validationError}
              onDismiss={() => setValidationError(null)}
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {isEmptyOrWhitespace
                ? 'Enter text above to enable rewriting.'
                : 'Ready to refine with your selected preferences.'}
            </p>

            <Button
              type="submit"
              variant="primary"
              isLoading={isBusy}
              disabled={!canSubmit}
              className="w-full sm:w-auto"
            >
              {!isBusy &&
                (mode === 'workflow' ? (
                  <Workflow className="h-4 w-4" aria-hidden="true" />
                ) : mode === 'shorten' ? (
                  <Minimize2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                ))}
              {isBusy
                ? mode === 'workflow'
                  ? 'Running 4-step workflow...'
                  : mode === 'shorten'
                    ? 'Shortening text...'
                    : 'Refining writing...'
                : mode === 'workflow'
                  ? 'Run 4-step workflow'
                  : mode === 'shorten'
                    ? 'Shorten & compare'
                    : 'Improve writing'}
            </Button>
          </div>
        </form>

        <div className="xl:col-span-6">
          {mode === 'workflow' ? (
            <WorkflowPipelinePanel
              pipeline={workflowPipeline.pipeline}
              error={workflowPipeline.error}
              onDismissError={workflowPipeline.clearError}
              onRunAgain={() => void runHumanize()}
              onReset={workflowPipeline.reset}
              canRunAgain={canSubmit}
              onOpenInMeaningMatcher={openInMeaningMatcher}
            />
          ) : (
            <ResultPanel
              result={result}
              lastIntensity={lastIntensity}
              isLoading={isLoading}
              loadingHint={getLoadingHint(
                mode,
                compareMeaning,
                includeAnalysis,
                includeAlternatives,
              )}
              error={error}
              onDismissError={clearError}
              onRewriteAgain={() => void runHumanize()}
              onReset={reset}
              canRewriteAgain={canSubmit}
              alternativesRequested={mode === 'humanize' && includeAlternatives}
              activeTab={resultTab}
              onActiveTabChange={(tab) =>
                setWorkspace((prev) => ({ ...prev, resultTab: tab }))
              }
              selectedVersionIdx={selectedVersionIdx}
              onSelectedVersionIdxChange={(idx) =>
                setWorkspace((prev) => ({ ...prev, selectedVersionIdx: idx }))
              }
              editableOutput={editableOutput}
              onEditableOutputChange={(nextOutput) =>
                setWorkspace((prev) => ({ ...prev, editableOutput: nextOutput }))
              }
              onOpenInMeaningMatcher={openInMeaningMatcher}
            />
          )}
        </div>
      </div>
    </div>
  )
}

export function WorkspacePage() {
  const { resetKey } = useOutletContext<WorkspaceOutletContext>()
  return <WorkspaceContent key={resetKey} />
}
