import { joinClasses } from '../../utils/cn'

interface ProgressIndicatorProps {
  label: string
  score: number | null
  observation?: string
}

function getBarColorClass(score: number): string {
  if (score >= 80) {
    return 'bg-emerald-600 dark:bg-emerald-500'
  }
  if (score >= 60) {
    return 'bg-indigo-600 dark:bg-indigo-400'
  }
  return 'bg-amber-600 dark:bg-amber-500'
}

export function ProgressIndicator({
  label,
  score,
  observation,
}: ProgressIndicatorProps) {
  const clamped =
    score === null ? null : Math.max(0, Math.min(100, Math.round(score)))

  return (
    <div className="space-y-1.5 rounded-lg border border-zinc-200 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-zinc-800 dark:text-zinc-200">
          {label}
        </span>
        <span className="font-mono text-zinc-600 dark:text-zinc-400">
          {clamped === null ? 'Not assessed' : `${clamped} / 100`}
        </span>
      </div>

      {clamped !== null ? (
        <div
          role="progressbar"
          aria-label={`${label} score`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={clamped}
          className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
        >
          <div
            className={joinClasses(
              'h-full rounded-full transition-all duration-300',
              getBarColorClass(clamped),
            )}
            style={{ width: `${clamped}%` }}
          />
        </div>
      ) : (
        <div className="h-1.5 w-full rounded-full bg-zinc-200/70 dark:bg-zinc-800/70" />
      )}

      {observation && (
        <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          {observation}
        </p>
      )}
    </div>
  )
}
