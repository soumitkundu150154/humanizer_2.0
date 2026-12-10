import {
  ArrowLeftRight,
  BarChart3,
  Check,
  Copy,
  FileText,
  Loader2,
  RefreshCw,
  RotateCcw,
  Scale,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import type { ApiClientError } from '../../services/api'
import type {
  HumanizeIntensity,
  HumanizeResponse,
  MeaningMatchResponse,
  ResultTab,
} from '../../types/humanizer'
import { countWords, formatSignedDelta } from '../../utils/writingOptions'
import { Button } from '../ui/Button'
import { CopyButton } from '../ui/CopyButton'
import { StatusMessage } from '../ui/StatusMessage'
import { Tabs, type TabItem } from '../ui/Tabs'
import { TiltCard } from '../ui/TiltCard'
import { AlternativeSelector } from './AlternativeSelector'
import { AnalysisPanel } from './AnalysisPanel'
import { ComparisonPanel } from './ComparisonPanel'
import { MeaningMatchCard } from './MeaningMatchCard'
import { PreservationWarnings } from './PreservationWarnings'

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
  activeTab: ResultTab
  onActiveTabChange: (tab: ResultTab) => void
  selectedVersionIdx: number
  onSelectedVersionIdxChange: (idx: number) => void
  editableOutput: string
  onEditableOutputChange: (value: string) => void
  onOpenInMeaningMatcher: (payload: {
    textA: string
    textB: string
    preloadedResult?: MeaningMatchResponse | null
  }) => void
}

interface ActiveResultBodyProps {
  result: HumanizeResponse
  isLoading: boolean
  onRewriteAgain: () => void
  onReset: () => void
  canRewriteAgain: boolean
  alternativesRequested: boolean
  activeTab: ResultTab
  onActiveTabChange: (tab: ResultTab) => void
  selectedVersionIdx: number
  onSelectedVersionIdxChange: (idx: number) => void
  editableOutput: string
  onEditableOutputChange: (value: string) => void
  onOpenInMeaningMatcher: (payload: {
    textA: string
    textB: string
    preloadedResult?: MeaningMatchResponse | null
  }) => void
}

function ActiveResultBody({
  result,
  isLoading,
  onRewriteAgain,
  onReset,
  canRewriteAgain,
  alternativesRequested,
  activeTab,
  onActiveTabChange,
  selectedVersionIdx,
  onSelectedVersionIdxChange,
  editableOutput,
  onEditableOutputChange,
  onOpenInMeaningMatcher,
}: ActiveResultBodyProps) {
  const [copyFeedback, setCopyFeedback] = useState<{
    status: 'success' | 'error'
    message: string
  } | null>(null)

  const selectedAlternative =
    selectedVersionIdx >= 0 && result.alternatives
      ? result.alternatives[selectedVersionIdx] ?? null
      : null

  const handleSelectVersion = (nextIdx: number) => {
    onSelectedVersionIdxChange(nextIdx)
    const nextText =
      nextIdx >= 0 && result.alternatives?.[nextIdx]
        ? result.alternatives[nextIdx].rewritten_text
        : result.rewritten_text
    onEditableOutputChange(nextText)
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
    <div className="animate-spring-enter space-y-4">
      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={onActiveTabChange}
        ariaLabel="Result workspace views"
      />

      {activeTab === 'result' && (
        <div
          id="tabpanel-result"
          role="tabpanel"
          aria-labelledby="tab-result"
          className="animate-spring-enter space-y-4"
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
          <div className="liquid-glass-subtle grid grid-cols-3 gap-2 rounded-xl p-2.5 text-center text-xs">
            <div>
              <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                Original
              </span>
              <span className="font-mono font-semibold tabular-nums text-zinc-800 dark:text-zinc-200">
                {result.word_count.original} words
              </span>
            </div>
            <div className="border-x border-zinc-200/75 dark:border-white/8">
              <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                {selectedAlternative ? 'Selected' : 'Rewritten'}
              </span>
              <span className="font-mono font-semibold tabular-nums text-zinc-800 dark:text-zinc-200">
                {currentWordCount} words
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                Word Delta
              </span>
              <span className="font-mono font-semibold tabular-nums text-zinc-800 dark:text-zinc-200">
                {formatSignedDelta(wordDelta)}
              </span>
            </div>
          </div>

          {/* Editable & Selectable Output */}
          <div className="overflow-hidden rounded-xl border border-zinc-200/90 bg-white/65 shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] dark:border-white/10 dark:bg-zinc-950/55 dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.28)]">
            <div className="flex items-center justify-between border-b border-zinc-200/70 bg-white/45 px-3.5 py-2 dark:border-white/8 dark:bg-white/[0.02]">
              <label
                htmlFor="rewritten-output-editor"
                className="text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                {result.shorten_level ? 'Shortened Text' : 'Improved Text'}
              </label>
              <CopyButton
                text={editableOutput}
                label="Copy text"
                ariaLabel={
                  result.shorten_level
                    ? 'Copy shortened text'
                    : 'Copy improved text'
                }
              />
            </div>
            <textarea
              id="rewritten-output-editor"
              value={editableOutput}
              onChange={(event) => onEditableOutputChange(event.target.value)}
              rows={10}
              className="block w-full resize-y bg-transparent px-3.5 py-3 text-sm leading-relaxed text-zinc-900 transition-all duration-200 focus:bg-white/95 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:text-zinc-100 dark:focus:bg-zinc-950/85"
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
                  : result.shorten_level
                    ? 'Copy shortened text'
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

              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  onOpenInMeaningMatcher({
                    textA: result.original_text,
                    textB: editableOutput,
                    preloadedResult: result.meaning_match ?? null,
                  })
                }
                disabled={isLoading}
              >
                <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                Open in Meaning Matcher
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
            <div className="liquid-glass-subtle rounded-xl p-3.5 text-xs">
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

          {result.meaning_match && (
            <MeaningMatchCard
              match={result.meaning_match}
              title="Meaning Matcher Verification"
              labelA="Original"
              labelB="Shortened"
            />
          )}
        </div>
      )}

      {activeTab === 'comparison' && (
        <div
          id="tabpanel-comparison"
          role="tabpanel"
          aria-labelledby="tab-comparison"
          className="animate-spring-enter space-y-4"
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
          className="animate-spring-enter"
        >
          <AnalysisPanel
            analysis={result.analysis}
            qualityReport={result.quality_report}
          />
        </div>
      )}
    </div>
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
  activeTab,
  onActiveTabChange,
  selectedVersionIdx,
  onSelectedVersionIdxChange,
  editableOutput,
  onEditableOutputChange,
  onOpenInMeaningMatcher,
}: ResultPanelProps) {
  return (
    <TiltCard
      maxTilt={0.85}
      className="liquid-glass flex flex-col overflow-hidden rounded-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/70 px-4 py-3.5 dark:border-white/8">
        <div>
          <h2 className="text-sm font-semibold tracking-[-0.01em] text-zinc-900 dark:text-zinc-100">
            Refined Output Workspace
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Inspect, compare, edit, or copy your improved text.
          </p>
        </div>

        {result && (
          <div className="animate-spring-pop flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
            <span className="liquid-glass-subtle rounded-lg px-2.5 py-0.5 capitalize text-zinc-700 dark:text-zinc-200">
              {result.style}
            </span>
            {result.shorten_level ? (
              <>
                <span className="liquid-glass-subtle rounded-lg border border-cyan-300/60 px-2.5 py-0.5 capitalize text-cyan-800 dark:border-cyan-400/30 dark:text-cyan-200">
                  Shorten: {result.shorten_level}
                </span>
                {typeof result.length_change_percent === 'number' && (
                  <span className="liquid-glass-subtle rounded-lg px-2.5 py-0.5 tabular-nums text-zinc-700 dark:text-zinc-200">
                    {result.length_change_percent > 0
                      ? `+${result.length_change_percent}%`
                      : `${result.length_change_percent}%`}
                  </span>
                )}
              </>
            ) : (
              lastIntensity && (
                <span className="liquid-glass-subtle rounded-lg px-2.5 py-0.5 capitalize text-zinc-700 dark:text-zinc-200">
                  {lastIntensity}
                </span>
              )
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
            className="animate-spring-enter flex items-center gap-3 rounded-xl border border-indigo-200/80 bg-indigo-50/75 px-4 py-3.5 text-sm text-indigo-900 backdrop-blur-md dark:border-indigo-400/25 dark:bg-indigo-500/15 dark:text-indigo-200"
          >
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
            <div>
              <p className="font-medium">Processing your draft</p>
              <p className="text-xs opacity-85">{loadingHint}</p>
            </div>
          </div>
        )}

        {!result && !isLoading && (
          <div className="liquid-glass-subtle rounded-xl border-dashed px-5 py-12 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/20 via-violet-500/20 to-cyan-500/20 text-indigo-600 ring-1 ring-indigo-400/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] dark:text-indigo-300">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-3.5 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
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
            activeTab={activeTab}
            onActiveTabChange={onActiveTabChange}
            selectedVersionIdx={selectedVersionIdx}
            onSelectedVersionIdxChange={onSelectedVersionIdxChange}
            editableOutput={editableOutput}
            onEditableOutputChange={onEditableOutputChange}
            onOpenInMeaningMatcher={onOpenInMeaningMatcher}
          />
        )}
      </div>
    </TiltCard>
  )
}
