import {
  AlertCircle,
  ArrowLeftRight,
  Eraser,
  RefreshCw,
  Scale,
  ServerOff,
} from 'lucide-react'
import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { ComparisonPanel } from '../components/results/ComparisonPanel'
import { MeaningMatchCard } from '../components/results/MeaningMatchCard'
import { Button } from '../components/ui/Button'
import { CopyButton } from '../components/ui/CopyButton'
import { StatusMessage } from '../components/ui/StatusMessage'
import { TiltCard } from '../components/ui/TiltCard'
import type { WorkspaceOutletContext } from '../layouts/MainLayout'
import { joinClasses } from '../utils/cn'
import { countDiffWords } from '../utils/textDiff'
import { MAX_INPUT_CHARACTERS } from '../utils/writingOptions'

export function MeaningMatcherPage() {
  const {
    apiStatus,
    apiCheckError,
    apiChecking,
    onRefreshApiStatus,
    matcher,
    setMatcher,
    meaningMatch,
  } = useOutletContext<WorkspaceOutletContext>()

  const { textA, textB, preserveCitations } = matcher
  const [validationError, setValidationError] = useState<string | null>(null)

  const { result, isLoading, error, announcement, compare, reset, clearError } =
    meaningMatch

  const wordsA = countDiffWords(textA)
  const wordsB = countDiffWords(textB)
  const overLimitA = textA.length > MAX_INPUT_CHARACTERS
  const overLimitB = textB.length > MAX_INPUT_CHARACTERS
  const trimmedA = textA.trim()
  const trimmedB = textB.trim()
  const canSubmit =
    trimmedA.length > 0 &&
    trimmedB.length > 0 &&
    !overLimitA &&
    !overLimitB &&
    !isLoading

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!trimmedA || !trimmedB) {
      setValidationError(
        'Please paste both Paragraph A and Paragraph B before comparing.',
      )
      return
    }

    if (overLimitA || overLimitB) {
      setValidationError(
        `Each paragraph must be ${MAX_INPUT_CHARACTERS.toLocaleString()} characters or fewer.`,
      )
      return
    }

    setValidationError(null)
    await compare({
      text_a: textA,
      text_b: textB,
      preserve_citations: preserveCitations,
    })
  }

  const handleSwap = () => {
    setMatcher((prev) => ({
      ...prev,
      textA: prev.textB,
      textB: prev.textA,
    }))
    setValidationError(null)
    clearError()
  }

  const handleClearAll = () => {
    setMatcher((prev) => ({
      ...prev,
      textA: '',
      textB: '',
    }))
    setValidationError(null)
    reset()
  }

  const showApiProblemBanner =
    !apiChecking &&
    (apiCheckError !== null || (apiStatus !== null && !apiStatus.api_connected))

  return (
    <div className="animate-spring-enter space-y-6">
      {/* Screen reader status announcements */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Header */}
      <section className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-300/60 bg-indigo-50/75 px-3 py-1 text-[11px] font-semibold text-indigo-700 dark:border-indigo-400/25 dark:bg-indigo-500/15 dark:text-indigo-200">
          <Scale className="h-3 w-3" aria-hidden="true" />
          <span>Semantic &amp; Length Verification</span>
        </div>
        <h1 className="bg-gradient-to-r from-indigo-700 via-violet-700 to-cyan-700 bg-clip-text text-2xl font-semibold tracking-[-0.02em] text-transparent dark:from-indigo-200 dark:via-violet-200 dark:to-cyan-200 sm:text-[26px]">
          Meaning Matcher
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-slate-300/80">
          Paste two paragraphs side by side to check whether they express the same
          core meaning in shorter or different wording, or whether facts and
          claims actually differ.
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

      {/* Dual Paragraph Form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Paragraph A */}
          <TiltCard
            maxTilt={0.85}
            pauseOnInputFocus
            className="liquid-glass flex flex-col overflow-hidden rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-200/70 bg-white/45 px-4 py-2.5 backdrop-blur-md dark:border-indigo-200/10 dark:bg-white/[0.03]">
              <label
                htmlFor="meaning-paragraph-a"
                className="text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300"
              >
                Paragraph A — Original / Reference
              </label>
              <div className="flex items-center gap-1">
                <CopyButton
                  text={textA}
                  label="Copy"
                  ariaLabel="Copy Paragraph A text"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => {
                    setMatcher((prev) => ({ ...prev, textA: '' }))
                    setValidationError(null)
                  }}
                  disabled={isLoading || textA.length === 0}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-900/5 hover:text-zinc-800 disabled:pointer-events-none disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-200"
                >
                  <Eraser className="h-3 w-3" aria-hidden="true" />
                  Clear
                </button>
              </div>
            </div>
            <textarea
              id="meaning-paragraph-a"
              value={textA}
              onChange={(e) => {
                const next = e.target.value
                setMatcher((prev) => ({ ...prev, textA: next }))
                if (validationError) setValidationError(null)
                if (error) clearError()
              }}
              placeholder="Paste the original or first paragraph here..."
              rows={8}
              disabled={isLoading}
              aria-invalid={overLimitA}
              className="min-h-[200px] w-full flex-1 resize-y bg-transparent p-4 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:outline-none disabled:opacity-60 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
            <div className="flex items-center justify-between border-t border-zinc-200/70 bg-white/35 px-4 py-2 text-[11px] tabular-nums text-zinc-500 dark:border-indigo-200/10 dark:bg-white/[0.02] dark:text-zinc-400">
              <span>{wordsA.toLocaleString()} words</span>
              <span
                className={joinClasses(
                  overLimitA
                    ? 'font-semibold text-rose-600 dark:text-rose-400'
                    : '',
                )}
              >
                {textA.length.toLocaleString()} /{' '}
                {MAX_INPUT_CHARACTERS.toLocaleString()} chars
              </span>
            </div>
          </TiltCard>

          {/* Paragraph B */}
          <TiltCard
            maxTilt={0.85}
            pauseOnInputFocus
            className="liquid-glass flex flex-col overflow-hidden rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-200/70 bg-white/45 px-4 py-2.5 backdrop-blur-md dark:border-indigo-200/10 dark:bg-white/[0.03]">
              <label
                htmlFor="meaning-paragraph-b"
                className="text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300"
              >
                Paragraph B — Compared / Shortened
              </label>
              <div className="flex items-center gap-1">
                <CopyButton
                  text={textB}
                  label="Copy"
                  ariaLabel="Copy Paragraph B text"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => {
                    setMatcher((prev) => ({ ...prev, textB: '' }))
                    setValidationError(null)
                  }}
                  disabled={isLoading || textB.length === 0}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-900/5 hover:text-zinc-800 disabled:pointer-events-none disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-200"
                >
                  <Eraser className="h-3 w-3" aria-hidden="true" />
                  Clear
                </button>
              </div>
            </div>
            <textarea
              id="meaning-paragraph-b"
              value={textB}
              onChange={(e) => {
                const next = e.target.value
                setMatcher((prev) => ({ ...prev, textB: next }))
                if (validationError) setValidationError(null)
                if (error) clearError()
              }}
              placeholder="Paste the second or shortened paragraph here to compare meaning..."
              rows={8}
              disabled={isLoading}
              aria-invalid={overLimitB}
              className="min-h-[200px] w-full flex-1 resize-y bg-transparent p-4 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:outline-none disabled:opacity-60 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
            <div className="flex items-center justify-between border-t border-zinc-200/70 bg-white/35 px-4 py-2 text-[11px] tabular-nums text-zinc-500 dark:border-indigo-200/10 dark:bg-white/[0.02] dark:text-zinc-400">
              <span>{wordsB.toLocaleString()} words</span>
              <span
                className={joinClasses(
                  overLimitB
                    ? 'font-semibold text-rose-600 dark:text-rose-400'
                    : '',
                )}
              >
                {textB.length.toLocaleString()} /{' '}
                {MAX_INPUT_CHARACTERS.toLocaleString()} chars
              </span>
            </div>
          </TiltCard>
        </div>

        {/* Action & Options Bar */}
        <div className="liquid-glass-subtle flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-200">
              <input
                type="checkbox"
                checked={preserveCitations}
                onChange={(e) =>
                  setMatcher((prev) => ({
                    ...prev,
                    preserveCitations: e.target.checked,
                  }))
                }
                disabled={isLoading}
                className="h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 dark:border-indigo-300/30 dark:bg-zinc-900"
              />
              <span>Check citations &amp; numbers strictly</span>
            </label>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleSwap}
              disabled={isLoading || (!textA && !textB)}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
              Swap A ↔ B
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearAll}
              disabled={isLoading || (!textA && !textB && !result)}
            >
              Reset all
            </Button>
          </div>

          <Button
            type="submit"
            variant="primary"
            isLoading={isLoading}
            disabled={!canSubmit}
            className="w-full sm:w-auto"
          >
            {!isLoading && <Scale className="h-4 w-4" aria-hidden="true" />}
            {isLoading ? 'Comparing meaning...' : 'Compare meaning'}
          </Button>
        </div>

        {/* Validation Error */}
        {validationError && (
          <StatusMessage
            variant="warning"
            title="Check your input"
            message={validationError}
            onDismiss={() => setValidationError(null)}
          />
        )}

        {/* API Error */}
        {error && (
          <StatusMessage
            variant={error.isNetworkError ? 'warning' : 'error'}
            title={
              error.isNetworkError
                ? 'Could not reach Humanly AI backend'
                : 'Meaning comparison failed'
            }
            message={error.message}
            details={error.details}
            onDismiss={clearError}
          />
        )}
      </form>

      {/* Loading banner */}
      {isLoading && (
        <div
          role="status"
          className="liquid-glass-subtle flex items-center gap-3 rounded-2xl px-4 py-3 text-sm text-indigo-700 dark:text-indigo-200"
        >
          <span
            className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent"
            aria-hidden="true"
          />
          <span>
            Analyzing shared core meaning, factual preservation, and length
            difference...
          </span>
        </div>
      )}

      {/* Results Section */}
      {result && (
        <div className="space-y-5">
          <MeaningMatchCard
            match={result}
            title="Meaning Matcher Result"
            labelA="Paragraph A"
            labelB="Paragraph B"
          />

          <TiltCard
            maxTilt={0.75}
            className="liquid-glass animate-spring-enter overflow-hidden rounded-2xl p-4 sm:p-5"
          >
            <div className="mb-3 space-y-1">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Word-Level Text Comparison
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Inspect exact additions, removals, and rephrasing between
                Paragraph A and Paragraph B.
              </p>
            </div>
            <ComparisonPanel
              originalText={result.text_a}
              rewrittenText={result.text_b}
              versionLabel="Paragraph B"
            />
          </TiltCard>
        </div>
      )}
    </div>
  )
}
