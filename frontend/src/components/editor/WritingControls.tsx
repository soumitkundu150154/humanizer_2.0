import type {
  HumanizeIntensity,
  RewriteMode,
  ShortenLevel,
  WritingStyle,
} from '../../types/humanizer'
import { joinClasses } from '../../utils/cn'
import {
  INTENSITY_LEVELS,
  SHORTEN_LEVELS,
  WRITING_STYLES,
} from '../../utils/writingOptions'
import { TiltCard } from '../ui/TiltCard'

interface WritingControlsProps {
  mode: RewriteMode
  onModeChange: (mode: RewriteMode) => void
  style: WritingStyle
  onStyleChange: (style: WritingStyle) => void
  intensity: HumanizeIntensity
  onIntensityChange: (intensity: HumanizeIntensity) => void
  shortenLevel: ShortenLevel
  onShortenLevelChange: (level: ShortenLevel) => void
  compareMeaning: boolean
  onCompareMeaningChange: (checked: boolean) => void
  preserveMeaning: boolean
  onPreserveMeaningChange: (checked: boolean) => void
  preserveCitations: boolean
  onPreserveCitationsChange: (checked: boolean) => void
  disabled?: boolean
}

const ACTIVE_STYLE_ACCENTS: Record<WritingStyle, string> = {
  academic:
    'border-indigo-400/75 bg-indigo-50/90 text-indigo-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_14px_-4px_rgba(99,102,241,0.3)] dark:border-indigo-400/50 dark:bg-indigo-500/22 dark:text-indigo-200 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_4px_16px_-4px_rgba(99,102,241,0.35)]',
  professional:
    'border-sky-400/75 bg-sky-50/90 text-sky-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_14px_-4px_rgba(14,165,233,0.3)] dark:border-sky-400/50 dark:bg-sky-500/20 dark:text-sky-200 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_4px_16px_-4px_rgba(56,189,248,0.32)]',
  conversational:
    'border-emerald-400/75 bg-emerald-50/90 text-emerald-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_14px_-4px_rgba(16,185,129,0.3)] dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_4px_16px_-4px_rgba(52,211,153,0.32)]',
  simple:
    'border-amber-400/75 bg-amber-50/90 text-amber-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_14px_-4px_rgba(245,158,11,0.3)] dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_4px_16px_-4px_rgba(251,191,36,0.3)]',
  technical:
    'border-violet-400/75 bg-violet-50/90 text-violet-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_14px_-4px_rgba(139,92,246,0.3)] dark:border-violet-400/50 dark:bg-violet-500/22 dark:text-violet-200 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_4px_16px_-4px_rgba(167,139,250,0.35)]',
}

export function WritingControls({
  mode,
  onModeChange,
  style,
  onStyleChange,
  intensity,
  onIntensityChange,
  shortenLevel,
  onShortenLevelChange,
  compareMeaning,
  onCompareMeaningChange,
  preserveMeaning,
  onPreserveMeaningChange,
  preserveCitations,
  onPreserveCitationsChange,
  disabled = false,
}: WritingControlsProps) {
  const selectedStyleMeta = WRITING_STYLES.find((item) => item.value === style)
  const selectedIntensityMeta = INTENSITY_LEVELS.find(
    (item) => item.value === intensity,
  )
  const selectedShortenMeta = SHORTEN_LEVELS.find(
    (item) => item.value === shortenLevel,
  )

  return (
    <TiltCard maxTilt={1.15} className="liquid-glass overflow-hidden rounded-2xl p-4">
      <div className="space-y-5">
      {/* Processing Mode */}
      <fieldset disabled={disabled} className="space-y-2.5">
        <legend className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-slate-400">
          Writing Mode
        </legend>

        <div
          role="radiogroup"
          aria-label="Writing mode"
          className="grid grid-cols-1 gap-2 sm:grid-cols-3"
        >
          <button
            type="button"
            role="radio"
            aria-checked={mode === 'humanize'}
            disabled={disabled}
            onClick={() => onModeChange('humanize')}
            className={joinClasses(
              'spring-press rounded-xl border px-3 py-2 text-center text-xs font-medium',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500',
              'disabled:cursor-not-allowed disabled:opacity-60',
              mode === 'humanize'
                ? 'border-indigo-400/75 bg-indigo-50/90 text-indigo-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_14px_-4px_rgba(99,102,241,0.3)] dark:border-indigo-400/50 dark:bg-indigo-500/22 dark:text-indigo-200 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_4px_16px_-4px_rgba(99,102,241,0.35)]'
                : 'border-zinc-200/80 bg-white/55 text-zinc-700 hover:border-zinc-300 hover:bg-white/85 dark:border-indigo-200/10 dark:bg-slate-900/45 dark:text-slate-300 dark:hover:border-indigo-300/25 dark:hover:bg-slate-800/65',
            )}
          >
            Improve &amp; Humanize
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={mode === 'shorten'}
            disabled={disabled}
            onClick={() => onModeChange('shorten')}
            className={joinClasses(
              'spring-press rounded-xl border px-3 py-2 text-center text-xs font-medium',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500',
              'disabled:cursor-not-allowed disabled:opacity-60',
              mode === 'shorten'
                ? 'border-cyan-400/75 bg-cyan-50/90 text-cyan-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_14px_-4px_rgba(6,182,212,0.3)] dark:border-cyan-400/50 dark:bg-cyan-500/20 dark:text-cyan-200 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_4px_16px_-4px_rgba(34,211,238,0.32)]'
                : 'border-zinc-200/80 bg-white/55 text-zinc-700 hover:border-zinc-300 hover:bg-white/85 dark:border-indigo-200/10 dark:bg-slate-900/45 dark:text-slate-300 dark:hover:border-indigo-300/25 dark:hover:bg-slate-800/65',
            )}
          >
            Shorten &amp; Compare
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={mode === 'workflow'}
            disabled={disabled}
            onClick={() => onModeChange('workflow')}
            className={joinClasses(
              'spring-press rounded-xl border px-3 py-2 text-center text-xs font-medium',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500',
              'disabled:cursor-not-allowed disabled:opacity-60',
              mode === 'workflow'
                ? 'border-fuchsia-400/75 bg-fuchsia-50/90 text-fuchsia-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_14px_-4px_rgba(217,70,239,0.28)] dark:border-fuchsia-400/45 dark:bg-fuchsia-500/18 dark:text-fuchsia-200 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_4px_16px_-4px_rgba(232,121,249,0.3)]'
                : 'border-zinc-200/80 bg-white/55 text-zinc-700 hover:border-zinc-300 hover:bg-white/85 dark:border-indigo-200/10 dark:bg-slate-900/45 dark:text-slate-300 dark:hover:border-indigo-300/25 dark:hover:bg-slate-800/65',
            )}
          >
            4-Step Workflow
          </button>
        </div>

        <p className="text-xs leading-relaxed text-zinc-600 dark:text-slate-400">
          {mode === 'workflow'
            ? 'Live step-by-step pipeline: Compress paragraph -> Compare vs. original -> Re-humanize compressed draft -> Compare final vs. compressed.'
            : mode === 'shorten'
              ? 'Condense your text with AI and verify that the shortened version still preserves the original meaning.'
              : 'Refine flow, clarity, and tone with optional analysis and alternative phrasings.'}
        </p>
      </fieldset>

      {/* Writing Style */}
      <fieldset
        disabled={disabled}
        className="space-y-2.5 border-t border-zinc-200/70 pt-4 dark:border-indigo-200/10"
      >
        <legend className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-slate-400">
          Writing Style
        </legend>

        <div
          role="radiogroup"
          aria-label="Writing style"
          className="grid grid-cols-2 gap-2 sm:grid-cols-5"
        >
          {WRITING_STYLES.map((option) => {
            const active = option.value === style
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={disabled}
                onClick={() => onStyleChange(option.value)}
                className={joinClasses(
                  'spring-press rounded-xl border px-2.5 py-2 text-center text-xs font-medium',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500',
                  'disabled:cursor-not-allowed disabled:opacity-60',
                  active
                    ? ACTIVE_STYLE_ACCENTS[option.value]
                    : 'border-zinc-200/80 bg-white/55 text-zinc-700 hover:border-zinc-300 hover:bg-white/85 dark:border-indigo-200/10 dark:bg-slate-900/45 dark:text-slate-300 dark:hover:border-indigo-300/25 dark:hover:bg-slate-800/65',
                )}
              >
                {option.label}
              </button>
            )
          })}
        </div>

        {selectedStyleMeta && (
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-slate-400">
            <span className="font-medium text-zinc-800 dark:text-slate-200">
              {selectedStyleMeta.label}:
            </span>{' '}
            {selectedStyleMeta.description}
          </p>
        )}
      </fieldset>

      {(mode === 'shorten' || mode === 'workflow') && (
        /* AI Shorten Level */
        <fieldset
          disabled={disabled}
          className="space-y-2.5 border-t border-zinc-200/70 pt-4 dark:border-indigo-200/10"
        >
          <legend className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-slate-400">
            {mode === 'workflow' ? 'Step 1 · Shorten Target' : 'Shorten Target'}
          </legend>

          <div
            role="radiogroup"
            aria-label="Shorten target level"
            className="grid grid-cols-3 gap-2"
          >
            {SHORTEN_LEVELS.map((option) => {
              const active = option.value === shortenLevel
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={disabled}
                  onClick={() => onShortenLevelChange(option.value)}
                  className={joinClasses(
                    'spring-press rounded-xl border px-2.5 py-2 text-center text-xs font-medium',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500',
                    'disabled:cursor-not-allowed disabled:opacity-60',
                    active
                      ? 'border-cyan-400/75 bg-cyan-50/90 text-cyan-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_14px_-4px_rgba(6,182,212,0.3)] dark:border-cyan-400/50 dark:bg-cyan-500/20 dark:text-cyan-200 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_4px_16px_-4px_rgba(34,211,238,0.32)]'
                      : 'border-zinc-200/80 bg-white/55 text-zinc-700 hover:border-zinc-300 hover:bg-white/85 dark:border-indigo-200/10 dark:bg-slate-900/45 dark:text-slate-300 dark:hover:border-indigo-300/25 dark:hover:bg-slate-800/65',
                  )}
                >
                  {option.label}
                </button>
              )
            })}
          </div>

          {selectedShortenMeta && (
            <p className="text-xs leading-relaxed text-zinc-600 dark:text-slate-400">
              <span className="font-medium text-zinc-800 dark:text-slate-200">
                {selectedShortenMeta.label}:
              </span>{' '}
              {selectedShortenMeta.description}
            </p>
          )}

          {mode === 'shorten' && (
            <label className="liquid-glass-subtle spring-press widget-hover mt-2 flex cursor-pointer items-start gap-2.5 rounded-xl p-3 text-xs">
              <input
                type="checkbox"
                checked={compareMeaning}
                onChange={(event) => onCompareMeaningChange(event.target.checked)}
                disabled={disabled}
                className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-cyan-500 focus:ring-cyan-500 dark:border-slate-600 dark:bg-slate-900"
              />
              <span>
                <span className="block font-medium text-zinc-800 dark:text-slate-200">
                  Auto-compare with Meaning Matcher
                </span>
                <span className="mt-0.5 block text-zinc-500 dark:text-slate-400">
                  Verify right after shortening that core meaning stays intact.
                </span>
              </span>
            </label>
          )}
        </fieldset>
      )}

      {(mode === 'humanize' || mode === 'workflow') && (
        /* Editing Intensity */
        <fieldset
          disabled={disabled}
          className="space-y-2.5 border-t border-zinc-200/70 pt-4 dark:border-indigo-200/10"
        >
          <legend className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-slate-400">
            {mode === 'workflow'
              ? 'Step 3 · Re-humanize Intensity'
              : 'Editing Intensity'}
          </legend>

          <div
            role="radiogroup"
            aria-label="Editing intensity"
            className="grid grid-cols-3 gap-2"
          >
            {INTENSITY_LEVELS.map((option) => {
              const active = option.value === intensity
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={disabled}
                  onClick={() => onIntensityChange(option.value)}
                  className={joinClasses(
                    'spring-press rounded-xl border px-3 py-2 text-center text-xs font-medium',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500',
                    'disabled:cursor-not-allowed disabled:opacity-60',
                    active
                      ? 'border-violet-400/75 bg-violet-50/90 text-violet-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_14px_-4px_rgba(139,92,246,0.3)] dark:border-violet-400/50 dark:bg-violet-500/22 dark:text-violet-200 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_4px_16px_-4px_rgba(139,92,246,0.35)]'
                      : 'border-zinc-200/80 bg-white/55 text-zinc-700 hover:border-zinc-300 hover:bg-white/85 dark:border-indigo-200/10 dark:bg-slate-900/45 dark:text-slate-300 dark:hover:border-indigo-300/25 dark:hover:bg-slate-800/65',
                  )}
                >
                  {option.label}
                </button>
              )
            })}
          </div>

          {selectedIntensityMeta && (
            <p className="text-xs leading-relaxed text-zinc-600 dark:text-slate-400">
              <span className="font-medium text-zinc-800 dark:text-slate-200">
                {selectedIntensityMeta.label}:
              </span>{' '}
              {selectedIntensityMeta.description}
            </p>
          )}
        </fieldset>
      )}

      {/* Preservation Options */}
      <fieldset
        disabled={disabled}
        className="space-y-2.5 border-t border-zinc-200/70 pt-4 dark:border-indigo-200/10"
      >
        <legend className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-slate-400">
          Preservation Safeguards
        </legend>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="liquid-glass-subtle spring-press widget-hover flex cursor-pointer items-start gap-2.5 rounded-xl p-3 text-xs">
            <input
              type="checkbox"
              checked={preserveMeaning}
              onChange={(event) => onPreserveMeaningChange(event.target.checked)}
              disabled={disabled}
              className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-indigo-500 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-900"
            />
            <span>
              <span className="block font-medium text-zinc-800 dark:text-slate-200">
                Preserve meaning
              </span>
              <span className="mt-0.5 block text-zinc-500 dark:text-slate-400">
                Keep core arguments, numbers, and factual claims intact.
              </span>
            </span>
          </label>

          <label className="liquid-glass-subtle spring-press widget-hover flex cursor-pointer items-start gap-2.5 rounded-xl p-3 text-xs">
            <input
              type="checkbox"
              checked={preserveCitations}
              onChange={(event) => onPreserveCitationsChange(event.target.checked)}
              disabled={disabled}
              className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-indigo-500 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-900"
            />
            <span>
              <span className="block font-medium text-zinc-800 dark:text-slate-200">
                Preserve citations
              </span>
              <span className="mt-0.5 block text-zinc-500 dark:text-slate-400">
                Keep inline citations, references, and URLs verbatim.
              </span>
            </span>
          </label>
        </div>
      </fieldset>
      </div>
    </TiltCard>
  )
}
