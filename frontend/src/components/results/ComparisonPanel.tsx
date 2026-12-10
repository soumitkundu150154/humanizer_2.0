import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Equal,
  FileDiff,
} from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import type { DiffSegment } from '../../types/textDiff.ts'
import { joinClasses } from '../../utils/cn.ts'
import { computeTextDiff } from '../../utils/textDiff.ts'
import { CopyButton } from '../ui/CopyButton'

type ComparisonMode = 'side-by-side' | 'inline'

interface ComparisonPanelProps {
  originalText: string
  rewrittenText: string
  versionLabel: string
}

const REMOVED_HIGHLIGHT_CLASS =
  'rounded-xs bg-rose-100/90 px-0.5 text-rose-900 line-through decoration-rose-500/75 transition-shadow dark:bg-rose-950/75 dark:text-rose-200 dark:decoration-rose-400/75'

const ADDED_HIGHLIGHT_CLASS =
  'rounded-xs bg-emerald-100/90 px-0.5 text-emerald-900 no-underline transition-shadow dark:bg-emerald-950/75 dark:text-emerald-200'

const ACTIVE_RING_CLASS =
  'ring-2 ring-indigo-600 ring-offset-1 dark:ring-indigo-400 dark:ring-offset-zinc-950'

export function ComparisonPanel({
  originalText,
  rewrittenText,
  versionLabel,
}: ComparisonPanelProps) {
  const [mode, setMode] = useState<ComparisonMode>('side-by-side')
  const [activeChangeIdx, setActiveChangeIdx] = useState<number>(0)

  const originalChangeRefs = useRef<Map<number, HTMLElement>>(new Map())
  const improvedChangeRefs = useRef<Map<number, HTMLElement>>(new Map())

  const diff = useMemo(
    () => computeTextDiff(originalText, rewrittenText),
    [originalText, rewrittenText],
  )

  const totalChanges = diff.changes.length
  const safeActiveIndex =
    totalChanges > 0 ? Math.min(activeChangeIdx, totalChanges - 1) : 0

  const scrollToChange = (targetIdx: number) => {
    const primaryTarget =
      improvedChangeRefs.current.get(targetIdx) ??
      originalChangeRefs.current.get(targetIdx)
    primaryTarget?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })

    if (mode === 'side-by-side') {
      const secondaryTarget = originalChangeRefs.current.get(targetIdx)
      if (secondaryTarget && secondaryTarget !== primaryTarget) {
        secondaryTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }
    }
  }

  const handleSelectChange = (nextIdx: number) => {
    if (totalChanges === 0) return
    const wrapped = (nextIdx + totalChanges) % totalChanges
    setActiveChangeIdx(wrapped)
    scrollToChange(wrapped)
  }

  const setChangeRef = (
    map: Map<number, HTMLElement>,
    changeIndex: number | null,
    el: HTMLElement | null,
  ) => {
    if (changeIndex === null) return
    if (el) {
      map.set(changeIndex, el)
    } else {
      map.delete(changeIndex)
    }
  }

  const renderOriginalSegments = (segments: readonly DiffSegment[]) =>
    segments
      .filter((seg) => seg.type === 'unchanged' || seg.type === 'removed')
      .map((seg, idx) => {
        if (seg.type === 'unchanged') {
          return <span key={`orig-u-${idx}`}>{seg.value}</span>
        }
        const isActive = seg.changeIndex === safeActiveIndex
        return (
          <del
            key={`orig-r-${idx}`}
            ref={(el) =>
              setChangeRef(originalChangeRefs.current, seg.changeIndex, el)
            }
            data-change-index={seg.changeIndex ?? undefined}
            className={joinClasses(
              REMOVED_HIGHLIGHT_CLASS,
              isActive && ACTIVE_RING_CLASS,
            )}
          >
            {seg.value}
          </del>
        )
      })

  const renderImprovedSegments = (segments: readonly DiffSegment[]) =>
    segments
      .filter((seg) => seg.type === 'unchanged' || seg.type === 'added')
      .map((seg, idx) => {
        if (seg.type === 'unchanged') {
          return <span key={`imp-u-${idx}`}>{seg.value}</span>
        }
        const isActive = seg.changeIndex === safeActiveIndex
        return (
          <ins
            key={`imp-a-${idx}`}
            ref={(el) =>
              setChangeRef(improvedChangeRefs.current, seg.changeIndex, el)
            }
            data-change-index={seg.changeIndex ?? undefined}
            className={joinClasses(
              ADDED_HIGHLIGHT_CLASS,
              isActive && ACTIVE_RING_CLASS,
            )}
          >
            {seg.value}
          </ins>
        )
      })

  const { statistics } = diff
  const removedChanges = diff.changes.filter(
    (change) => change.removedText.length > 0,
  )

  return (
    <div className="space-y-4">
      {/* Mode Switcher & Legend */}
      <div className="liquid-glass-subtle flex flex-wrap items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-xs">
        <div
          role="radiogroup"
          aria-label="Comparison viewing mode"
          className="inline-flex rounded-lg border border-zinc-200/90 bg-white/80 p-0.5 dark:border-white/10 dark:bg-zinc-900/80"
        >
          <button
            type="button"
            role="radio"
            aria-checked={mode === 'side-by-side'}
            onClick={() => setMode('side-by-side')}
            className={joinClasses(
              'spring-press inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-indigo-600',
              mode === 'side-by-side'
                ? 'bg-indigo-600 text-white shadow-2xs dark:bg-indigo-500'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100',
            )}
          >
            <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
            Side-by-Side
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={mode === 'inline'}
            onClick={() => setMode('inline')}
            className={joinClasses(
              'spring-press inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-indigo-600',
              mode === 'inline'
                ? 'bg-indigo-600 text-white shadow-2xs dark:bg-indigo-500'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100',
            )}
          >
            <FileDiff className="h-3.5 w-3.5" aria-hidden="true" />
            Inline Changes
          </button>
        </div>

        {/* Color Legend */}
        <div
          aria-label="Highlight legend"
          className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-600 dark:text-zinc-400"
        >
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs border border-emerald-400 bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950"
              aria-hidden="true"
            />
            Added text
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs border border-rose-400 bg-rose-100 dark:border-rose-700 dark:bg-rose-950"
              aria-hidden="true"
            />
            Removed text
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs border border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-900"
              aria-hidden="true"
            />
            Unchanged
          </span>
        </div>
      </div>

      {!diff.hasChanges ? (
        <div
          role="status"
          className="liquid-glass-subtle flex items-center gap-2.5 rounded-xl px-3.5 py-3 text-xs text-zinc-700 dark:text-zinc-300"
        >
          <Equal className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
          <span>No textual changes detected between the original and selected version.</span>
        </div>
      ) : (
        <>
          {/* Change Statistics */}
          <section
            aria-label="Textual difference statistics"
            className="liquid-glass-subtle space-y-2.5 rounded-xl p-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                <ArrowLeftRight
                  className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400"
                  aria-hidden="true"
                />
                Change Statistics
              </span>

              {/* Change Navigation */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSelectChange(safeActiveIndex - 1)}
                  aria-label="Previous change"
                  className="spring-press inline-flex items-center gap-1 rounded-lg border border-zinc-200/90 bg-white/80 px-2 py-1 text-[11px] font-medium text-zinc-700 hover:bg-white focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-white/10 dark:bg-zinc-900/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Prev
                </button>
                <span
                  aria-live="polite"
                  className="min-w-14 text-center font-mono text-[11px] font-medium tabular-nums text-zinc-700 dark:text-zinc-300"
                >
                  {safeActiveIndex + 1} of {totalChanges}
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectChange(safeActiveIndex + 1)}
                  aria-label="Next change"
                  className="spring-press inline-flex items-center gap-1 rounded-lg border border-zinc-200/90 bg-white/80 px-2 py-1 text-[11px] font-medium text-zinc-700 hover:bg-white focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-white/10 dark:bg-zinc-900/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3 lg:grid-cols-5">
              <div className="widget-hover rounded-lg border border-zinc-200/80 bg-white/75 px-2.5 py-1.5 dark:border-white/8 dark:bg-zinc-900/75">
                <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                  Original / Improved Words
                </span>
                <span className="font-mono font-semibold tabular-nums text-zinc-800 dark:text-zinc-200">
                  {statistics.originalWordCount} / {statistics.improvedWordCount}
                </span>
              </div>

              <div className="widget-hover rounded-lg border border-zinc-200/80 bg-white/75 px-2.5 py-1.5 dark:border-white/8 dark:bg-zinc-900/75">
                <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                  Words Added / Removed
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  <span className="text-emerald-700 dark:text-emerald-400">
                    +{statistics.wordsAdded}
                  </span>{' '}
                  /{' '}
                  <span className="text-rose-700 dark:text-rose-400">
                    -{statistics.wordsRemoved}
                  </span>
                </span>
              </div>

              <div className="widget-hover rounded-lg border border-zinc-200/80 bg-white/75 px-2.5 py-1.5 dark:border-white/8 dark:bg-zinc-900/75">
                <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                  Original / Improved Chars
                </span>
                <span className="font-mono font-semibold tabular-nums text-zinc-800 dark:text-zinc-200">
                  {statistics.originalCharCount} / {statistics.improvedCharCount}
                </span>
              </div>

              <div className="widget-hover rounded-lg border border-zinc-200/80 bg-white/75 px-2.5 py-1.5 dark:border-white/8 dark:bg-zinc-900/75">
                <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                  Chars Added / Removed
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  <span className="text-emerald-700 dark:text-emerald-400">
                    +{statistics.charsAdded}
                  </span>{' '}
                  /{' '}
                  <span className="text-rose-700 dark:text-rose-400">
                    -{statistics.charsRemoved}
                  </span>
                </span>
              </div>

              <div className="widget-hover rounded-lg border border-zinc-200/80 bg-white/75 px-2.5 py-1.5 dark:border-white/8 dark:bg-zinc-900/75">
                <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                  Changed Segments
                </span>
                <span className="font-mono font-semibold tabular-nums text-zinc-800 dark:text-zinc-200">
                  {statistics.changedSegmentCount}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Counts reflect textual differences only (replacements count as both
              removed and added) — review edits against your original intent.
            </p>
          </section>
        </>
      )}

      {/* Viewing Modes */}
      {mode === 'side-by-side' ? (
        <div
          key="mode-side-by-side"
          className="animate-spring-enter grid grid-cols-1 gap-4 md:grid-cols-2"
        >
          <section
            aria-label="Original version"
            className="liquid-glass-subtle flex flex-col overflow-hidden rounded-xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-zinc-200/75 px-3.5 py-2 text-xs dark:border-white/8">
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                Original Version
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                  {statistics.originalWordCount}{' '}
                  {statistics.originalWordCount === 1 ? 'word' : 'words'}
                </span>
                <CopyButton
                  text={originalText}
                  label="Copy"
                  ariaLabel="Copy original version text"
                />
              </div>
            </div>
            <div className="max-h-96 overflow-y-auto whitespace-pre-wrap p-3.5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
              {diff.hasChanges ? renderOriginalSegments(diff.segments) : originalText}
            </div>
          </section>

          <section
            aria-label="Improved version"
            className="flex flex-col overflow-hidden rounded-xl border border-indigo-200/80 bg-indigo-50/35 backdrop-blur-sm dark:border-indigo-400/20 dark:bg-indigo-500/8"
          >
            <div className="flex items-center justify-between gap-2 border-b border-indigo-200/75 px-3.5 py-2 text-xs dark:border-indigo-400/20">
              <span className="font-semibold text-indigo-900 dark:text-indigo-200">
                {versionLabel}
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
                  {statistics.improvedWordCount}{' '}
                  {statistics.improvedWordCount === 1 ? 'word' : 'words'}
                </span>
                <CopyButton
                  text={rewrittenText}
                  label="Copy"
                  ariaLabel={`Copy ${versionLabel.toLowerCase()} text`}
                />
              </div>
            </div>
            <div className="max-h-96 overflow-y-auto whitespace-pre-wrap p-3.5 text-sm leading-relaxed text-zinc-900 dark:text-zinc-100">
              {diff.hasChanges ? renderImprovedSegments(diff.segments) : rewrittenText}
            </div>
          </section>
        </div>
      ) : (
        <div key="mode-inline" className="animate-spring-enter space-y-4">
          <section
            aria-label="Inline improved document"
            className="flex flex-col overflow-hidden rounded-xl border border-indigo-200/80 bg-indigo-50/35 backdrop-blur-sm dark:border-indigo-400/20 dark:bg-indigo-500/8"
          >
            <div className="flex items-center justify-between gap-2 border-b border-indigo-200/75 px-3.5 py-2 text-xs dark:border-indigo-400/20">
              <span className="font-semibold text-indigo-900 dark:text-indigo-200">
                {versionLabel} (Additions Highlighted)
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
                  {statistics.improvedWordCount}{' '}
                  {statistics.improvedWordCount === 1 ? 'word' : 'words'}
                </span>
                <CopyButton
                  text={rewrittenText}
                  label="Copy"
                  ariaLabel={`Copy ${versionLabel.toLowerCase()} text`}
                />
              </div>
            </div>
            <div className="max-h-96 overflow-y-auto whitespace-pre-wrap p-3.5 text-sm leading-relaxed text-zinc-900 dark:text-zinc-100">
              {diff.hasChanges ? renderImprovedSegments(diff.segments) : rewrittenText}
            </div>
          </section>

          {diff.hasChanges && removedChanges.length > 0 && (
            <section
              aria-label="Removed text segments"
              className="liquid-glass-subtle rounded-xl p-3.5"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <h3 className="font-semibold text-zinc-800 dark:text-zinc-200">
                  Removed Text ({removedChanges.length}{' '}
                  {removedChanges.length === 1 ? 'segment' : 'segments'})
                </h3>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Click a segment to locate its position above
                </span>
              </div>

              <ul className="mt-2.5 space-y-1.5">
                {removedChanges.map((change) => {
                  const isActive = change.index === safeActiveIndex
                  return (
                    <li key={`removed-item-${change.index}`}>
                      <button
                        type="button"
                        onClick={() => handleSelectChange(change.index)}
                        className={joinClasses(
                          'spring-press flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-xs focus-visible:outline-2 focus-visible:outline-indigo-600',
                          isActive
                            ? 'border-indigo-400 bg-indigo-50/60 dark:border-indigo-400/50 dark:bg-indigo-500/15'
                            : 'border-zinc-200/80 bg-white/75 hover:bg-white dark:border-white/8 dark:bg-zinc-900/75 dark:hover:bg-zinc-800/80',
                        )}
                      >
                        <span className="shrink-0 rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                          #{change.index + 1}
                        </span>
                        <span className="min-w-0 flex-1 whitespace-pre-wrap">
                          <del className={REMOVED_HIGHLIGHT_CLASS}>
                            {change.removedText}
                          </del>
                          {change.addedText.length > 0 && (
                            <span className="ml-2 text-zinc-500 dark:text-zinc-400">
                              →{' '}
                              <ins className={ADDED_HIGHLIGHT_CLASS}>
                                {change.addedText}
                              </ins>
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
