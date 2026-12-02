import { joinClasses } from '../../utils/cn'

interface ProgressIndicatorProps {
  label: string
  score: number | null
  observation?: string
}

function getBarColorClass(score: number): string {
  if (score >= 80) {
    return 'bg-gradient-to-r from-emerald-500 to-teal-500 dark:from-emerald-400 dark:to-teal-400'
  }
  if (score >= 60) {
    return 'bg-gradient-to-r from-indigo-500 to-sky-500 dark:from-indigo-400 dark:to-sky-400'
  }
  return 'bg-gradient-to-r from-amber-500 to-orange-500 dark:from-amber-400 dark:to-orange-400'
}

export function ProgressIndicator({
  label,
  score,
  observation,
}: ProgressIndicatorProps) {
  const clamped =
    score === null ? null : Math.max(0, Math.min(100, Math.round(score)))

  return (
    <div className="liquid-glass-subtle space-y-2 rounded-xl p-3.5 transition hover:border-zinc-300/90 dark:hover:border-white/12">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-zinc-800 dark:text-zinc-200">
          {label}
        </span>
        <span className="font-mono tabular-nums text-zinc-600 dark:text-zinc-400">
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
          className="h-2 w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800/80"
        >
          <div
            className={joinClasses(
              'h-full rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
              getBarColorClass(clamped),
            )}
            style={{ width: `${clamped}%` }}
          />
        </div>
      ) : (
        <div className="h-2 w-full rounded-full bg-zinc-200/60 dark:bg-zinc-800/60" />
      )}

      {observation && (
        <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          {observation}
        </p>
      )}
    </div>
  )
}
