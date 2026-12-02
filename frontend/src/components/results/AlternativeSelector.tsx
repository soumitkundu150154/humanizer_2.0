import { AlertTriangle, CheckCircle2, GitBranch } from 'lucide-react'
import type { AlternativeRewrite } from '../../types/humanizer'
import { joinClasses } from '../../utils/cn'

interface AlternativeSelectorProps {
  alternatives: AlternativeRewrite[]
  selectedIndex: number // -1 = primary rewrite, 0+ = alternative index
  onSelect: (index: number) => void
  primaryWordCount: number
}

export function AlternativeSelector({
  alternatives,
  selectedIndex,
  onSelect,
  primaryWordCount,
}: AlternativeSelectorProps) {
  if (alternatives.length === 0) {
    return (
      <div className="liquid-glass-subtle rounded-xl px-3.5 py-2.5 text-xs text-zinc-600 dark:text-zinc-400">
        No distinct alternative phrasings were generated beyond the primary rewrite.
      </div>
    )
  }

  const selectedAlternative =
    selectedIndex >= 0 ? alternatives[selectedIndex] ?? null : null

  return (
    <div className="liquid-glass-subtle space-y-2.5 rounded-xl p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
          <GitBranch
            className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400"
            aria-hidden="true"
          />
          Version Selector
        </span>
        <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
          Primary + {alternatives.length}{' '}
          {alternatives.length === 1 ? 'alternative' : 'alternatives'}
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label="Select rewrite version"
        className="flex flex-wrap gap-2"
      >
        <button
          type="button"
          role="radio"
          aria-checked={selectedIndex === -1}
          onClick={() => onSelect(-1)}
          className={joinClasses(
            'spring-press rounded-lg border px-2.5 py-1.5 text-xs font-medium tabular-nums focus-visible:outline-2 focus-visible:outline-indigo-600',
            selectedIndex === -1
              ? 'border-indigo-400/70 bg-indigo-50/90 text-indigo-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200'
              : 'border-zinc-200/90 bg-white/75 text-zinc-700 hover:bg-white dark:border-white/10 dark:bg-zinc-900/70 dark:text-zinc-300 dark:hover:bg-zinc-800',
          )}
        >
          Primary ({primaryWordCount}w)
        </button>

        {alternatives.map((alt, idx) => {
          const active = selectedIndex === idx
          return (
            <button
              key={`${alt.approach}-${idx}`}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelect(idx)}
              className={joinClasses(
                'spring-press inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium tabular-nums focus-visible:outline-2 focus-visible:outline-indigo-600',
                active
                  ? 'border-indigo-400/70 bg-indigo-50/90 text-indigo-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200'
                  : 'border-zinc-200/90 bg-white/75 text-zinc-700 hover:bg-white dark:border-white/10 dark:bg-zinc-900/70 dark:text-zinc-300 dark:hover:bg-zinc-800',
              )}
            >
              <span>
                Alt {idx + 1} ({alt.word_count}w)
              </span>
              {alt.preservation_status === 'review' && (
                <AlertTriangle
                  className="h-3 w-3 text-amber-600 dark:text-amber-400"
                  aria-label="Needs preservation review"
                />
              )}
            </button>
          )
        })}
      </div>

      {selectedAlternative && (
        <div className="animate-spring-enter space-y-1.5 border-t border-zinc-200/75 pt-2 text-xs dark:border-white/8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-zinc-700 dark:text-zinc-300">
              <span className="font-medium">Approach:</span>{' '}
              {selectedAlternative.approach}
            </span>
            <span
              className={joinClasses(
                'inline-flex items-center gap-1 font-medium',
                selectedAlternative.preservation_status === 'passed'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400',
              )}
            >
              {selectedAlternative.preservation_status === 'passed' ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Preservation: {selectedAlternative.preservation_status}
            </span>
          </div>

          {selectedAlternative.preservation_warnings.length > 0 && (
            <ul className="list-disc space-y-0.5 pl-4 text-amber-800 dark:text-amber-300">
              {selectedAlternative.preservation_warnings.map((warn, i) => (
                <li key={`${warn}-${i}`}>{warn}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
