import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { joinClasses } from '../../utils/cn'
import { TiltCard } from '../ui/TiltCard'

interface AdvancedOptionsProps {
  includeAnalysis: boolean
  onIncludeAnalysisChange: (checked: boolean) => void
  includeAlternatives: boolean
  onIncludeAlternativesChange: (checked: boolean) => void
  alternativeCount: number
  onAlternativeCountChange: (count: number) => void
  disabled?: boolean
}

export function AdvancedOptions({
  includeAnalysis,
  onIncludeAnalysisChange,
  includeAlternatives,
  onIncludeAlternativesChange,
  alternativeCount,
  onAlternativeCountChange,
  disabled = false,
}: AdvancedOptionsProps) {
  const [isExpanded, setIsExpanded] = useState<boolean>(false)

  const enabledCount = (includeAnalysis ? 1 : 0) + (includeAlternatives ? 1 : 0)

  return (
    <TiltCard maxTilt={1.15} className="liquid-glass overflow-hidden rounded-2xl">
      <button
        type="button"
        aria-expanded={isExpanded}
        aria-controls="advanced-options-panel"
        onClick={() => setIsExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-medium text-zinc-800 transition hover:bg-white/40 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:text-zinc-200 dark:hover:bg-white/4"
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal
            className="h-4 w-4 text-zinc-500 dark:text-zinc-400"
            aria-hidden="true"
          />
          <span>Advanced Intelligence Options</span>
          {enabledCount > 0 && (
            <span className="animate-spring-pop rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
              {enabledCount} active
            </span>
          )}
        </span>

        <ChevronDown
          className={joinClasses(
            'h-4 w-4 text-zinc-500 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
            isExpanded && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      {isExpanded && (
        <div
          id="advanced-options-panel"
          className="animate-spring-enter space-y-3 border-t border-zinc-200/70 p-4 dark:border-white/8"
        >
          <label className="liquid-glass-subtle spring-press flex cursor-pointer items-start gap-2.5 rounded-xl p-3 text-xs hover:border-zinc-300/90 dark:hover:border-white/15">
            <input
              type="checkbox"
              checked={includeAnalysis}
              onChange={(event) => onIncludeAnalysisChange(event.target.checked)}
              disabled={disabled}
              className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-900"
            />
            <span>
              <span className="block font-medium text-zinc-800 dark:text-zinc-200">
                Include writing analysis & quality evaluation
              </span>
              <span className="mt-0.5 block text-zinc-500 dark:text-zinc-400">
                Runs pre-rewrite diagnostics and an isolated post-rewrite quality
                comparison (requires additional processing time).
              </span>
            </span>
          </label>

          <div className="liquid-glass-subtle rounded-xl p-3 text-xs">
            <label className="flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={includeAlternatives}
                onChange={(event) =>
                  onIncludeAlternativesChange(event.target.checked)
                }
                disabled={disabled}
                className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-900"
              />
              <span>
                <span className="block font-medium text-zinc-800 dark:text-zinc-200">
                  Generate alternative versions
                </span>
                <span className="mt-0.5 block text-zinc-500 dark:text-zinc-400">
                  Explore up to 2 distinct phrasing approaches alongside the primary
                  rewrite.
                </span>
              </span>
            </label>

            {includeAlternatives && (
              <div className="animate-spring-enter mt-3 flex items-center justify-between border-t border-zinc-200/70 pt-2.5 dark:border-white/8">
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  Number of alternatives
                </span>
                <div
                  role="radiogroup"
                  aria-label="Number of alternatives"
                  className="inline-flex rounded-lg border border-zinc-200/90 bg-white/80 p-0.5 dark:border-white/10 dark:bg-zinc-900/80"
                >
                  {[1, 2].map((count) => {
                    const active = alternativeCount === count
                    return (
                      <button
                        key={count}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        disabled={disabled}
                        onClick={() => onAlternativeCountChange(count)}
                        className={joinClasses(
                          'spring-press rounded-md px-2.5 py-1 text-xs font-medium',
                          active
                            ? 'bg-indigo-600 text-white shadow-2xs dark:bg-indigo-500'
                            : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100',
                        )}
                      >
                        {count} {count === 1 ? 'version' : 'versions'}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </TiltCard>
  )
}
