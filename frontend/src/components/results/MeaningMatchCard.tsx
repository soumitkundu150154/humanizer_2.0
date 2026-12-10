import {
  AlertTriangle,
  CheckCircle2,
  Equal,
  GitCompareArrows,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import type {
  MeaningMatchResponse,
  MeaningMatchVerdict,
} from '../../types/humanizer'
import { joinClasses } from '../../utils/cn'
import { ProgressIndicator } from '../ui/ProgressIndicator'
import { TiltCard } from '../ui/TiltCard'
import { PreservationWarnings } from './PreservationWarnings'

interface MeaningMatchCardProps {
  match: MeaningMatchResponse
  title?: string
  labelA?: string
  labelB?: string
}

const VERDICT_META: Record<
  MeaningMatchVerdict,
  {
    badgeClass: string
    icon: typeof CheckCircle2
  }
> = {
  same_meaning_shorter: {
    badgeClass:
      'border-emerald-300/80 bg-emerald-50/85 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200',
    icon: Minimize2,
  },
  same_meaning_similar_length: {
    badgeClass:
      'border-indigo-300/80 bg-indigo-50/85 text-indigo-800 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-200',
    icon: Equal,
  },
  same_meaning_longer: {
    badgeClass:
      'border-sky-300/80 bg-sky-50/85 text-sky-800 dark:border-sky-400/35 dark:bg-sky-500/15 dark:text-sky-200',
    icon: Maximize2,
  },
  partially_similar: {
    badgeClass:
      'border-amber-300/80 bg-amber-50/85 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200',
    icon: GitCompareArrows,
  },
  different_meaning: {
    badgeClass:
      'border-rose-300/80 bg-rose-50/85 text-rose-800 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200',
    icon: AlertTriangle,
  },
}

function formatLengthDeltaLabel(percent: number): string {
  const rounded = Math.round(Math.abs(percent) * 10) / 10
  if (percent < -0.5) {
    return `${rounded}% shorter`
  }
  if (percent > 0.5) {
    return `${rounded}% longer`
  }
  return 'Similar length'
}

export function MeaningMatchCard({
  match,
  title = 'Meaning Matcher Assessment',
  labelA = 'Original',
  labelB = 'Compared',
}: MeaningMatchCardProps) {
  const verdictMeta = VERDICT_META[match.verdict]
  const VerdictIcon = verdictMeta.icon
  const lengthLabel = formatLengthDeltaLabel(match.length_change_percent)
  const wordDeltaSigned =
    match.word_delta > 0 ? `+${match.word_delta}` : `${match.word_delta}`

  return (
    <TiltCard
      maxTilt={0.95}
      className="liquid-glass animate-spring-enter space-y-4 rounded-2xl p-4 sm:p-5"
    >
      {/* Header row with verdict badge & length summary */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold tracking-wider uppercase text-zinc-500 dark:text-zinc-400">
            {title}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={joinClasses(
                'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-semibold',
                verdictMeta.badgeClass,
              )}
            >
              <VerdictIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{match.verdict_label}</span>
            </span>

            <span className="liquid-glass-subtle inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-200">
              {match.is_same_meaning ? (
                <CheckCircle2
                  className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400"
                  aria-hidden="true"
                />
              ) : (
                <AlertTriangle
                  className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400"
                  aria-hidden="true"
                />
              )}
              <span>{lengthLabel}</span>
            </span>
          </div>
        </div>

        {/* Word & character comparison metrics */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="liquid-glass-subtle rounded-xl px-3 py-1.5 tabular-nums text-zinc-700 dark:text-zinc-200">
            <span className="text-zinc-500 dark:text-zinc-400">Words: </span>
            <strong className="font-semibold">
              {match.word_count_a} → {match.word_count_b}
            </strong>{' '}
            <span className="text-zinc-500 dark:text-zinc-400">
              ({wordDeltaSigned})
            </span>
          </div>
          <div className="liquid-glass-subtle rounded-xl px-3 py-1.5 tabular-nums text-zinc-700 dark:text-zinc-200">
            <span className="text-zinc-500 dark:text-zinc-400">Chars: </span>
            <strong className="font-semibold">
              {match.char_count_a} → {match.char_count_b}
            </strong>
          </div>
        </div>
      </div>

      {/* Summary explanation */}
      <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-200">
        {match.verdict_summary}
      </p>

      {/* Similarity progress */}
      <ProgressIndicator
        label="Semantic Similarity Estimate"
        score={match.meaning_similarity_score}
        observation={`Comparing ${labelA} (${match.word_count_a} words) vs. ${labelB} (${match.word_count_b} words).`}
      />

      {/* Shared points & key differences */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="liquid-glass-subtle widget-hover rounded-xl p-3.5">
          <h3 className="text-xs font-semibold tracking-wider uppercase text-emerald-700 dark:text-emerald-300">
            Shared Core Points
          </h3>
          {match.shared_core_points.length > 0 ? (
            <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
              {match.shared_core_points.map((point, idx) => (
                <li key={`${point}-${idx}`}>{point}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
              No overlapping core claims identified.
            </p>
          )}
        </div>

        <div className="liquid-glass-subtle widget-hover rounded-xl p-3.5">
          <h3 className="text-xs font-semibold tracking-wider uppercase text-amber-700 dark:text-amber-300">
            Key Differences
          </h3>
          {match.key_differences.length > 0 ? (
            <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
              {match.key_differences.map((diff, idx) => (
                <li key={`${diff}-${idx}`}>{diff}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
              No substantive differences in meaning detected.
            </p>
          )}
        </div>
      </div>

      {/* Deterministic preservation report */}
      <PreservationWarnings report={match.preservation_report} />

      {/* Editorial disclaimer */}
      {match.disclaimer && (
        <p className="text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
          {match.disclaimer}
        </p>
      )}
    </TiltCard>
  )
}
