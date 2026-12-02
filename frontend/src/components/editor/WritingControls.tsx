import type { HumanizeIntensity, WritingStyle } from '../../types/humanizer'
import { joinClasses } from '../../utils/cn'
import { INTENSITY_LEVELS, WRITING_STYLES } from '../../utils/writingOptions'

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
    <div className="liquid-glass space-y-5 rounded-2xl p-4">
      {/* Writing Style */}
      <fieldset disabled={disabled} className="space-y-2.5">
        <legend className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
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
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600',
                  'disabled:cursor-not-allowed disabled:opacity-60',
                  active
                    ? 'border-indigo-400/70 bg-indigo-50/90 text-indigo-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_2px_8px_-2px_rgba(79,70,229,0.2)] dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
                    : 'border-zinc-200/80 bg-white/55 text-zinc-700 hover:border-zinc-300 hover:bg-white/85 dark:border-white/8 dark:bg-zinc-950/45 dark:text-zinc-300 dark:hover:border-white/15 dark:hover:bg-zinc-900/70',
                )}
              >
                {option.label}
              </button>
            )
          })}
        </div>

        {selectedStyleMeta && (
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            <span className="font-medium text-zinc-800 dark:text-zinc-200">
              {selectedStyleMeta.label}:
            </span>{' '}
            {selectedStyleMeta.description}
          </p>
        )}
      </fieldset>

      {/* Editing Intensity */}
      <fieldset
        disabled={disabled}
        className="space-y-2.5 border-t border-zinc-200/70 pt-4 dark:border-white/8"
      >
        <legend className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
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
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600',
                  'disabled:cursor-not-allowed disabled:opacity-60',
                  active
                    ? 'border-indigo-400/70 bg-indigo-50/90 text-indigo-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_2px_8px_-2px_rgba(79,70,229,0.2)] dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
                    : 'border-zinc-200/80 bg-white/55 text-zinc-700 hover:border-zinc-300 hover:bg-white/85 dark:border-white/8 dark:bg-zinc-950/45 dark:text-zinc-300 dark:hover:border-white/15 dark:hover:bg-zinc-900/70',
                )}
              >
                {option.label}
              </button>
            )
          })}
        </div>

        {selectedIntensityMeta && (
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            <span className="font-medium text-zinc-800 dark:text-zinc-200">
              {selectedIntensityMeta.label}:
            </span>{' '}
            {selectedIntensityMeta.description}
          </p>
        )}
      </fieldset>

      {/* Preservation Options */}
      <fieldset
        disabled={disabled}
        className="space-y-2.5 border-t border-zinc-200/70 pt-4 dark:border-white/8"
      >
        <legend className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Preservation Safeguards
        </legend>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="liquid-glass-subtle spring-press flex cursor-pointer items-start gap-2.5 rounded-xl p-3 text-xs hover:border-zinc-300/90 dark:hover:border-white/15">
            <input
              type="checkbox"
              checked={preserveMeaning}
              onChange={(event) => onPreserveMeaningChange(event.target.checked)}
              disabled={disabled}
              className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-900"
            />
            <span>
              <span className="block font-medium text-zinc-800 dark:text-zinc-200">
                Preserve meaning
              </span>
              <span className="mt-0.5 block text-zinc-500 dark:text-zinc-400">
                Keep core arguments, numbers, and factual claims intact.
              </span>
            </span>
          </label>

          <label className="liquid-glass-subtle spring-press flex cursor-pointer items-start gap-2.5 rounded-xl p-3 text-xs hover:border-zinc-300/90 dark:hover:border-white/15">
            <input
              type="checkbox"
              checked={preserveCitations}
              onChange={(event) => onPreserveCitationsChange(event.target.checked)}
              disabled={disabled}
              className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-900"
            />
            <span>
              <span className="block font-medium text-zinc-800 dark:text-zinc-200">
                Preserve citations
              </span>
              <span className="mt-0.5 block text-zinc-500 dark:text-zinc-400">
                Keep inline citations, references, and URLs verbatim.
              </span>
            </span>
          </label>
        </div>
      </fieldset>
    </div>
  )
}
