import {
  ArrowLeftRight,
  BarChart3,
  Check,
  Copy,
  FileText,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import type { ApiClientError } from '../../services/api'
import type {
  HumanizeIntensity,
  HumanizeResponse,
} from '../../types/humanizer'
import { countWords, formatSignedDelta } from '../../utils/writingOptions'
import { Button } from '../ui/Button'
import { StatusMessage } from '../ui/StatusMessage'
import { Tabs, type TabItem } from '../ui/Tabs'
import { AlternativeSelector } from './AlternativeSelector'
import { AnalysisPanel } from './AnalysisPanel'
import { ComparisonPanel } from './ComparisonPanel'
import { PreservationWarnings } from './PreservationWarnings'

type ResultTab = 'result' | 'comparison' | 'analysis'

interface ResultPanelProps {
  result: HumanizeResponse | null
  lastIntensity: HumanizeIntensity | null
  isLoading: boolean
  loadingHint: string
  error: ApiClientError | null
  onDismissError: () => void
  onRewriteAgain: () => void
  onReset: () => void
  canRewriteAgain: boolean
  alternativesRequested: boolean
}

interface ActiveResultBodyProps {
  result: HumanizeResponse
  isLoading: boolean
  onRewriteAgain: () => void
  onReset: () => void
  canRewriteAgain: boolean
  alternativesRequested: boolean
}

function ActiveResultBody({
  result,
  isLoading,
  onRewriteAgain,
  onReset,
  canRewriteAgain,
  alternativesRequested,
}: ActiveResultBodyProps) {
  const [activeTab, setActiveTab] = useState<ResultTab>('result')
  const [selectedVersionIdx, setSelectedVersionIdx] = useState<number>(-1)
  const [editableOutput, setEditableOutput] = useState<string>(
    result.rewritten_text,
  )
  const [copyFeedback, setCopyFeedback] = useState<{
    status: 'success' | 'error'
    message: string
  } | null>(null)

  const selectedAlternative =
    selectedVersionIdx >= 0 && result.alternatives
      ? result.alternatives[selectedVersionIdx] ?? null
      : null

  const handleSelectVersion = (nextIdx: number) => {
    setSelectedVersionIdx(nextIdx)
    const nextText =
      nextIdx >= 0 && result.alternatives?.[nextIdx]
        ? result.alternatives[nextIdx].rewritten_text
        : result.rewritten_text
    setEditableOutput(nextText)
    setCopyFeedback(null)
  }

  const handleCopy = async () => {
    if (!editableOutput) return
    try {
      await navigator.clipboard.writeText(editableOutput)
      setCopyFeedback({ status: 'success', message: 'Copied to clipboard' })
      window.setTimeout(() => {
        setCopyFeedback((prev) =>
          prev?.status === 'success' ? null : prev,
        )
      }, 2500)
    } catch {
      setCopyFeedback({
        status: 'error',
        message: 'Clipboard access blocked — select and copy text manually.',
      })
    }
  }

  const tabs: TabItem<ResultTab>[] = [
    {
      id: 'result',
      label: 'Improved Result',
      icon: <FileText className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      id: 'comparison',
      label: 'Comparison',
      icon: <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      id: 'analysis',
      label: 'Writing Analysis',
      badge: result.analysis ? 'Ready' : undefined,
      icon: <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />,
    },
  ]

  const currentWordCount = countWords(editableOutput)
  const wordDelta = currentWordCount - result.word_count.original
  const versionLabel = selectedAlternative
    ? `Alternative ${selectedVersionIdx + 1}`
    : 'Improved Version'

  return (
    <>
      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={setActiveTab}
        ariaLabel="Result workspace views"
      />

      {activeTab === 'result' && (
        <div
          id="tabpanel-result"
          role="tabpanel"
          aria-labelledby="tab-result"
          className="space-y-4"
        >
          {Array.isArray(result.alternatives) &&
            (result.alternatives.length > 0 || alternativesRequested) && (
              <AlternativeSelector
                alternatives={result.alternatives}
                selectedIndex={selectedVersionIdx}
                onSelect={handleSelectVersion}
                primaryWordCount={result.word_count.rewritten}
              />
            )}

          {/* Metrics Bar */}
          <div className="grid grid-cols-3 gap-2 rounded-lg border border-zinc-200 bg-zinc-50/70 p-2.5 text-center text-xs dark:border-zinc-800 dark:bg-zinc-950/50">
            <div>
              <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                Original
              </span>
              <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                {result.word_count.original} words
              </span>
            </div>
            <div className="border-x border-zinc-200 dark:border-zinc-800">
              <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                {selectedAlternative ? 'Selected' : 'Rewritten'}
              </span>
              <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                {currentWordCount} words
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                Word Delta
              </span>
              <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                {formatSignedDelta(wordDelta)}
              </span>
            </div>
          </div>

          {/* Editable & Selectable Output */}
          <div>
            <label htmlFor="rewritten-output-editor" className="sr-only">
              Improved text output
            </label>
            <textarea
              id="rewritten-output-editor"
              value={editableOutput}
              onChange={(event) => setEditableOutput(event.target.value)}
              rows={10}
              className="block w-full resize-y rounded-lg border border-zinc-200 bg-zinc-50/40 px-3.5 py-3 text-sm leading-relaxed text-zinc-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-100 dark:focus:border-indigo-400 dark:focus:bg-zinc-950"
            />
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={handleCopy}
                disabled={!editableOutput}
              >
                {copyFeedback?.status === 'success' ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copyFeedback?.status === 'success'
                  ? 'Copied'
                  : 'Copy improved text'}
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={onRewriteAgain}
                disabled={!canRewriteAgain || isLoading}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Rewrite again
              </Button>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={onReset}
              disabled={isLoading}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear result
            </Button>
          </div>

          {copyFeedback?.status === 'error' && (
            <StatusMessage
              variant="warning"
              title="Copy failed"
              message={copyFeedback.message}
            />
          )}

          {result.changes_summary && result.changes_summary.length > 0 && (
            <div className="rounded-lg border border-zinc-200 bg-zinc-50/60 p-3.5 text-xs dark:border-zinc-800 dark:bg-zinc-950/50">
              <h3 className="font-semibold text-zinc-800 dark:text-zinc-200">
                Summary of Refinements
              </h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-zinc-600 dark:text-zinc-400">
                {result.changes_summary.map((item, idx) => (
                  <li key={`${item}-${idx}`}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {result.preservation_report && (
            <PreservationWarnings report={result.preservation_report} />
          )}
        </div>
      )}

      {activeTab === 'comparison' && (
        <div
          id="tabpanel-comparison"
          role="tabpanel"
          aria-labelledby="tab-comparison"
          className="space-y-4"
        >
          {Array.isArray(result.alternatives) &&
            (result.alternatives.length > 0 || alternativesRequested) && (
              <AlternativeSelector
                alternatives={result.alternatives}
                selectedIndex={selectedVersionIdx}
                onSelect={handleSelectVersion}
                primaryWordCount={result.word_count.rewritten}
              />
            )}

          <ComparisonPanel
            originalText={result.original_text}
            rewrittenText={editableOutput}
            versionLabel={versionLabel}
          />
        </div>
      )}

      {activeTab === 'analysis' && (
        <div
          id="tabpanel-analysis"
          role="tabpanel"
          aria-labelledby="tab-analysis"
        >
          <AnalysisPanel
            analysis={result.analysis}
            qualityReport={result.quality_report}
          />
        </div>
      )}
    </>
  )
}

export function ResultPanel({
  result,
  lastIntensity,
  isLoading,
  loadingHint,
  error,
  onDismissError,
  onRewriteAgain,
  onReset,
  canRewriteAgain,
  alternativesRequested,
}: ResultPanelProps) {
  return (
    <div className="flex flex-col rounded-xl border border-zinc-200 bg-white shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Refined Output Workspace
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Inspect, compare, edit, or copy your improved text.
          </p>
        </div>

        {result && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
            <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 capitalize text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
              {result.style}
            </span>
            {lastIntensity && (
              <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 capitalize text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                {lastIntensity}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="space-y-4 p-4">
        {error && (
          <StatusMessage
            variant="error"
            title={
              error.isNetworkError
                ? 'Backend connection unavailable'
                : 'Unable to refine writing'
            }
            message={error.message}
            details={error.details}
            onDismiss={onDismissError}
          />
        )}

        {isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-3 rounded-lg border border-indigo-200 bg-indigo-50/70 px-4 py-3.5 text-sm text-indigo-900 dark:border-indigo-900/70 dark:bg-indigo-950/40 dark:text-indigo-200"
          >
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
            <div>
              <p className="font-medium">Processing your draft</p>
              <p className="text-xs opacity-85">{loadingHint}</p>
            </div>
          </div>
        )}

        {!result && !isLoading && (
          <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50/50 px-5 py-12 text-center dark:border-zinc-700 dark:bg-zinc-950/40">
            <Sparkles
              className="mx-auto h-7 w-7 text-zinc-400 dark:text-zinc-500"
              aria-hidden="true"
            />
            <h3 className="mt-3 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
              Ready when your draft is
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Enter your text on the left, choose a writing style and editing
              intensity, and click <span className="font-medium">Improve writing</span>.
              You can compare before/after versions, inspect preservation checks,
              and optionally run quality analysis or generate alternatives.
            </p>
          </div>
        )}

        {result && (
          <ActiveResultBody
            key={`${result.original_text}-${result.rewritten_text}-${result.style}`}
            result={result}
            isLoading={isLoading}
            onRewriteAgain={onRewriteAgain}
            onReset={onReset}
            canRewriteAgain={canRewriteAgain}
            alternativesRequested={alternativesRequested}
          />
        )}
      </div>
    </div>
  )
}
