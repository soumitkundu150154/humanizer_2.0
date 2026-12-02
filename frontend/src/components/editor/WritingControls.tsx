import type { HumanizeIntensity, WritingStyle } from '../../types/humanizer'
import { joinClasses } from '../../utils/cn'
import { INTENSITY_LEVELS, WRITING_STYLES } from '../../utils/writingOptions'
import { TiltCard } from '../ui/TiltCard'

interface WritingControlsProps {
  style: WritingStyle
  onStyleChange: (style: WritingStyle) => void
  intensity: HumanizeIntensity
  onIntensityChange: (intensity: HumanizeIntensity) => void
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
  style,
  onStyleChange,
  intensity,
  onIntensityChange,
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

  return (
    <TiltCard maxTilt={1.15} className="liquid-glass overflow-hidden rounded-2xl p-4">
      <div className="space-y-5">
      {/* Writing Style */}
      <fieldset disabled={disabled} className="space-y-2.5">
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

      {/* Editing Intensity */}
      <fieldset
        disabled={disabled}
        className="space-y-2.5 border-t border-zinc-200/70 pt-4 dark:border-indigo-200/10"
      >
        <legend className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-slate-400">
          Editing Intensity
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
