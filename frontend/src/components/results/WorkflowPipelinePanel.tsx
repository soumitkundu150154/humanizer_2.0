import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  RefreshCw,
  RotateCcw,
  Scale,
  Workflow,
} from 'lucide-react'
import { useState } from 'react'
import type { ApiClientError } from '../../services/api'
import type {
  MeaningMatchResponse,
  WorkflowPipelineState,
  WorkflowStepState,
} from '../../types/humanizer'
import { joinClasses } from '../../utils/cn'
import { Button } from '../ui/Button'
import { CopyButton } from '../ui/CopyButton'
import { StatusMessage } from '../ui/StatusMessage'
import { TiltCard } from '../ui/TiltCard'
import { ComparisonPanel } from './ComparisonPanel'
import { MeaningMatchCard } from './MeaningMatchCard'
import { PreservationWarnings } from './PreservationWarnings'

interface WorkflowPipelinePanelProps {
  pipeline: WorkflowPipelineState | null
  error: ApiClientError | null
  onDismissError: () => void
  onRunAgain: () => void
  onReset: () => void
  canRunAgain: boolean
  onOpenInMeaningMatcher: (payload: {
    textA: string
    textB: string
    preloadedResult?: MeaningMatchResponse | null
  }) => void
}

function StepStatusIcon({ step }: { step: WorkflowStepState }) {
  switch (step.status) {
    case 'completed':
      return (
        <CheckCircle2
          className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
          aria-hidden="true"
        />
      )
    case 'running':
      return (
        <Loader2
          className="h-4 w-4 shrink-0 animate-spin text-indigo-600 dark:text-indigo-400"
          aria-hidden="true"
        />
      )
    case 'failed':
      return (
        <AlertCircle
          className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
          aria-hidden="true"
        />
      )
    case 'pending':
      return (
        <span
          aria-hidden="true"
          className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-zinc-400/70 text-[10px] font-semibold text-zinc-500 dark:border-slate-500/60 dark:text-slate-400"
        >
          {step.stepNumber}
        </span>
      )
  }
}

export function WorkflowPipelinePanel({
  pipeline,
  error,
  onDismissError,
  onRunAgain,
  onReset,
  canRunAgain,
  onOpenInMeaningMatcher,
}: WorkflowPipelinePanelProps) {
  const [showInitialDiff, setShowInitialDiff] = useState<boolean>(false)
  const [showFinalDiff, setShowFinalDiff] = useState<boolean>(true)

  return (
    <TiltCard
      maxTilt={0.85}
      className="liquid-glass flex flex-col overflow-hidden rounded-2xl"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/70 px-4 py-3.5 dark:border-white/8">
        <div>
          <h2 className="text-sm font-semibold tracking-[-0.01em] text-zinc-900 dark:text-zinc-100">
            4-Step Compress &amp; Humanize Workflow
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Compress → Compare Original → Re-humanize → Compare Compressed.
          </p>
        </div>

        {pipeline && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
            <span className="liquid-glass-subtle rounded-lg px-2.5 py-0.5 capitalize text-zinc-700 dark:text-zinc-200">
              {pipeline.style}
            </span>
            <span className="liquid-glass-subtle rounded-lg border border-cyan-300/60 px-2.5 py-0.5 capitalize text-cyan-800 dark:border-cyan-400/30 dark:text-cyan-200">
              Shorten: {pipeline.shortenLevel}
            </span>
            <span className="liquid-glass-subtle rounded-lg border border-violet-300/60 px-2.5 py-0.5 capitalize text-violet-800 dark:border-violet-400/30 dark:text-violet-200">
              Humanize: {pipeline.intensity}
            </span>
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
                : 'Workflow step failed'
            }
            message={error.message}
            details={error.details}
            onDismiss={onDismissError}
          />
        )}

        {/* Empty State */}
        {!pipeline && (
          <div className="liquid-glass-subtle rounded-xl border-dashed px-5 py-10 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/20 via-cyan-500/20 to-violet-500/20 text-indigo-600 ring-1 ring-indigo-400/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] dark:text-indigo-300">
              <Workflow className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-3.5 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
              Automated 4-Step Pipeline Ready
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Click <span className="font-medium">Run 4-step workflow</span> to
              watch each stage live:
            </p>
            <ol className="mx-auto mt-4 grid max-w-lg grid-cols-1 gap-2 text-left text-xs sm:grid-cols-2">
              <li className="liquid-glass-subtle rounded-xl px-3 py-2">
                <strong className="text-zinc-800 dark:text-zinc-200">
                  1. Compress Paragraph
                </strong>
                <span className="mt-0.5 block text-zinc-500 dark:text-zinc-400">
                  Shortens text to your target level.
                </span>
              </li>
              <li className="liquid-glass-subtle rounded-xl px-3 py-2">
                <strong className="text-zinc-800 dark:text-zinc-200">
                  2. Compare vs. Original
                </strong>
                <span className="mt-0.5 block text-zinc-500 dark:text-zinc-400">
                  Checks meaning preservation first.
                </span>
              </li>
              <li className="liquid-glass-subtle rounded-xl px-3 py-2">
                <strong className="text-zinc-800 dark:text-zinc-200">
                  3. Re-humanize
                </strong>
                <span className="mt-0.5 block text-zinc-500 dark:text-zinc-400">
                  Refines flow on the compressed draft.
                </span>
              </li>
              <li className="liquid-glass-subtle rounded-xl px-3 py-2">
                <strong className="text-zinc-800 dark:text-zinc-200">
                  4. Compare vs. Compressed
                </strong>
                <span className="mt-0.5 block text-zinc-500 dark:text-zinc-400">
                  Verifies final draft against Step 1.
                </span>
              </li>
            </ol>
          </div>
        )}

        {/* Active / Completed Pipeline */}
        {pipeline && (
          <div className="space-y-5">
            {/* Step-by-Step Progress Tracker */}
            <section
              aria-label="Workflow step progress"
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
            >
              {pipeline.steps.map((step) => (
                <div
                  key={step.key}
                  className={joinClasses(
                    'liquid-glass-subtle rounded-xl border px-3.5 py-2.5 text-xs transition-all duration-200',
                    step.status === 'running' &&
                      'border-indigo-400/75 bg-indigo-50/70 dark:border-indigo-400/45 dark:bg-indigo-500/15',
                    step.status === 'completed' &&
                      'border-emerald-300/70 bg-emerald-50/50 dark:border-emerald-500/30 dark:bg-emerald-500/10',
                    step.status === 'failed' &&
                      'border-rose-300/80 bg-rose-50/70 dark:border-rose-500/40 dark:bg-rose-950/35',
                    step.status === 'pending' && 'opacity-70',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-semibold text-zinc-800 dark:text-zinc-100">
                      <StepStatusIcon step={step} />
                      <span>
                        Step {step.stepNumber}: {step.title}
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      {step.status === 'running'
                        ? 'Active'
                        : step.status === 'completed'
                          ? 'Done'
                          : step.status === 'failed'
                            ? 'Failed'
                            : 'Queued'}
                    </span>
                  </div>
                  <p className="mt-1 pl-6 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {step.status === 'failed' && step.errorMessage
                      ? step.errorMessage
                      : step.description}
                  </p>
                </div>
              ))}
            </section>

            {/* Quick Workflow Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onRunAgain}
                  disabled={!canRunAgain || pipeline.isRunning}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Run workflow again
                </Button>

                {pipeline.humanizedResult && (
                  <CopyButton
                    text={pipeline.humanizedResult.rewritten_text}
                    label="Copy final humanized text"
                    ariaLabel="Copy final humanized text"
                    className="border border-indigo-300/70 bg-indigo-50/75 px-3 py-1.5 text-indigo-800 dark:border-indigo-400/35 dark:bg-indigo-500/20 dark:text-indigo-200"
                  />
                )}
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={onReset}
                disabled={pipeline.isRunning}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Clear workflow
              </Button>
            </div>

            {/* Word-count Progression Strip when Stage 1 or 3 exists */}
            {pipeline.compressedResult && (
              <div className="liquid-glass-subtle flex flex-wrap items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs tabular-nums">
                <span className="text-zinc-600 dark:text-zinc-300">
                  Original:{' '}
                  <strong>
                    {pipeline.compressedResult.word_count.original} words
                  </strong>
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 text-zinc-400"
                  aria-hidden="true"
                />
                <span className="text-cyan-700 dark:text-cyan-300">
                  Step 1 Compressed:{' '}
                  <strong>
                    {pipeline.compressedResult.word_count.rewritten} words
                  </strong>{' '}
                  ({pipeline.compressedResult.length_change_percent}%)
                </span>
                {pipeline.humanizedResult && (
                  <>
                    <ArrowRight
                      className="h-3.5 w-3.5 text-zinc-400"
                      aria-hidden="true"
                    />
                    <span className="text-indigo-700 dark:text-indigo-300">
                      Step 3 Humanized:{' '}
                      <strong>
                        {pipeline.humanizedResult.word_count.rewritten} words
                      </strong>
                    </span>
                  </>
                )}
              </div>
            )}

            {/* STEP 1 OUTPUT CARD */}
            {pipeline.compressedResult && (
              <section
                aria-label="Step 1 compressed output"
                className="animate-spring-enter space-y-3 rounded-2xl border border-cyan-300/60 bg-cyan-50/35 p-4 dark:border-cyan-400/20 dark:bg-cyan-500/8"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                      Step 1 Result · Compressed Draft
                    </p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      Shortened from {pipeline.compressedResult.word_count.original}{' '}
                      to {pipeline.compressedResult.word_count.rewritten} words (
                      {pipeline.compressedResult.length_change_percent}%)
                    </p>
                  </div>
                  <CopyButton
                    text={pipeline.compressedResult.rewritten_text}
                    label="Copy compressed text"
                    ariaLabel="Copy compressed text"
                  />
                </div>

                <div className="rounded-xl border border-zinc-200/80 bg-white/75 p-3.5 text-sm leading-relaxed text-zinc-900 dark:border-white/10 dark:bg-zinc-950/60 dark:text-zinc-100">
                  {pipeline.compressedResult.rewritten_text}
                </div>

                {pipeline.compressedResult.preservation_report && (
                  <PreservationWarnings
                    report={pipeline.compressedResult.preservation_report}
                  />
                )}
              </section>
            )}

            {/* STEP 2 OUTPUT CARD */}
            {pipeline.initialComparison && pipeline.compressedResult && (
              <section
                aria-label="Step 2 initial meaning comparison"
                className="animate-spring-enter space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                    Step 2 Result · Original vs. Compressed Meaning Check
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowInitialDiff((prev) => !prev)}
                      className="liquid-glass-subtle inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-white/70 dark:text-zinc-200 dark:hover:bg-white/10"
                    >
                      {showInitialDiff ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {showInitialDiff ? 'Hide diff' : 'Inspect word diff'}
                    </button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        onOpenInMeaningMatcher({
                          textA: pipeline.originalText,
                          textB: pipeline.compressedResult?.rewritten_text ?? '',
                          preloadedResult: pipeline.initialComparison,
                        })
                      }
                    >
                      <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                      Open in Meaning Matcher
                    </Button>
                  </div>
                </div>

                <MeaningMatchCard
                  match={pipeline.initialComparison}
                  title="Step 2 · Original vs. Compressed"
                  labelA="Original"
                  labelB="Compressed"
                />

                {showInitialDiff && (
                  <ComparisonPanel
                    originalText={pipeline.originalText}
                    rewrittenText={pipeline.compressedResult.rewritten_text}
                    versionLabel="Compressed (Step 1)"
                  />
                )}
              </section>
            )}

            {/* STEP 3 OUTPUT CARD */}
            {pipeline.humanizedResult && (
              <section
                aria-label="Step 3 final humanized output"
                className="animate-spring-enter space-y-3 rounded-2xl border border-indigo-300/70 bg-indigo-50/40 p-4 dark:border-indigo-400/25 dark:bg-indigo-500/10"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                      Step 3 Result · Re-humanized Output
                    </p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      Re-humanized from compressed text (
                      {pipeline.humanizedResult.word_count.original} →{' '}
                      {pipeline.humanizedResult.word_count.rewritten} words)
                    </p>
                  </div>
                  <CopyButton
                    text={pipeline.humanizedResult.rewritten_text}
                    label="Copy humanized text"
                    ariaLabel="Copy final humanized text"
                  />
                </div>

                <div className="rounded-xl border border-zinc-200/80 bg-white/80 p-3.5 text-sm leading-relaxed text-zinc-900 dark:border-white/10 dark:bg-zinc-950/65 dark:text-zinc-100">
                  {pipeline.humanizedResult.rewritten_text}
                </div>

                {pipeline.humanizedResult.changes_summary &&
                  pipeline.humanizedResult.changes_summary.length > 0 && (
                    <div className="liquid-glass-subtle rounded-xl p-3 text-xs">
                      <h4 className="font-semibold text-zinc-800 dark:text-zinc-200">
                        Re-humanization Refinements
                      </h4>
                      <ul className="mt-1 list-disc space-y-1 pl-4 text-zinc-600 dark:text-zinc-400">
                        {pipeline.humanizedResult.changes_summary.map(
                          (item, idx) => (
                            <li key={`${item}-${idx}`}>{item}</li>
                          ),
                        )}
                      </ul>
                    </div>
                  )}

                {pipeline.humanizedResult.preservation_report && (
                  <PreservationWarnings
                    report={pipeline.humanizedResult.preservation_report}
                  />
                )}
              </section>
            )}

            {/* STEP 4 OUTPUT CARD */}
            {pipeline.finalComparison &&
              pipeline.compressedResult &&
              pipeline.humanizedResult && (
                <section
                  aria-label="Step 4 final meaning comparison"
                  className="animate-spring-enter space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                      Step 4 Result · Compressed vs. Final Humanized Check
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowFinalDiff((prev) => !prev)}
                        className="liquid-glass-subtle inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-white/70 dark:text-zinc-200 dark:hover:bg-white/10"
                      >
                        {showFinalDiff ? (
                          <ChevronUp
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <ChevronDown
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        )}
                        {showFinalDiff ? 'Hide diff' : 'Inspect word diff'}
                      </button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          onOpenInMeaningMatcher({
                            textA:
                              pipeline.compressedResult?.rewritten_text ?? '',
                            textB:
                              pipeline.humanizedResult?.rewritten_text ?? '',
                            preloadedResult: pipeline.finalComparison,
                          })
                        }
                      >
                        <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                        Open in Meaning Matcher
                      </Button>
                    </div>
                  </div>

                  <MeaningMatchCard
                    match={pipeline.finalComparison}
                    title="Step 4 · Compressed (Step 1) vs. Humanized (Step 3)"
                    labelA="Compressed"
                    labelB="Humanized"
                  />

                  {showFinalDiff && (
                    <ComparisonPanel
                      originalText={pipeline.compressedResult.rewritten_text}
                      rewrittenText={pipeline.humanizedResult.rewritten_text}
                      versionLabel="Final Humanized (Step 3)"
                    />
                  )}
                </section>
              )}
          </div>
        )}
      </div>
    </TiltCard>
  )
}
