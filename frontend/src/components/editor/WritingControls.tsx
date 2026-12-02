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
    <div className="space-y-5 rounded-xl border border-zinc-200 bg-white p-4 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
      {/* Writing Style */}
      <fieldset disabled={disabled} className="space-y-2.5">
        <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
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
                  'rounded-lg border px-2.5 py-2 text-center text-xs font-medium transition',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600',
                  'disabled:cursor-not-allowed disabled:opacity-60',
                  active
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-200'
                    : 'border-zinc-200 bg-zinc-50/70 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:border-zinc-700',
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
      <fieldset disabled={disabled} className="space-y-2.5 border-t border-zinc-200 pt-4 dark:border-zinc-800">
        <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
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
                  'rounded-lg border px-3 py-2 text-center text-xs font-medium transition',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600',
                  'disabled:cursor-not-allowed disabled:opacity-60',
                  active
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-200'
                    : 'border-zinc-200 bg-zinc-50/70 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:border-zinc-700',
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
      <fieldset disabled={disabled} className="space-y-2.5 border-t border-zinc-200 pt-4 dark:border-zinc-800">
        <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Preservation Safeguards
        </legend>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3 text-xs transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/50 dark:hover:border-zinc-700">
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

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3 text-xs transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/50 dark:hover:border-zinc-700">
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
