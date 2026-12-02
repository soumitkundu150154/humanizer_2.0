import { AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react'
import type { PreservationReport, PreservationStatus } from '../../types/humanizer'
import { joinClasses } from '../../utils/cn'

interface PreservationWarningsProps {
  report: PreservationReport
}

const STATUS_META: Record<
  PreservationStatus,
  { label: string; containerClass: string }
> = {
  passed: {
    label: 'Preservation Check: Passed',
    containerClass:
      'border-emerald-200/90 bg-emerald-50/75 text-emerald-900 backdrop-blur-md dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-200',
  },
  review: {
    label: 'Preservation Check: Needs Review',
    containerClass:
      'border-amber-200/90 bg-amber-50/80 text-amber-900 backdrop-blur-md dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-200',
  },
  unavailable: {
    label: 'Preservation Check: Unavailable',
    containerClass:
      'border-zinc-200/90 bg-white/70 text-zinc-800 backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/70 dark:text-zinc-200',
  },
}

function StatusIcon({ status }: { status: PreservationStatus }) {
  switch (status) {
    case 'passed':
      return (
        <CheckCircle2
          className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
          aria-hidden="true"
        />
      )
    case 'review':
      return (
        <AlertTriangle
          className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
          aria-hidden="true"
        />
      )
    case 'unavailable':
      return (
        <HelpCircle
          className="h-4 w-4 shrink-0 text-zinc-500 dark:text-zinc-400"
          aria-hidden="true"
        />
      )
  }
}

export function PreservationWarnings({ report }: PreservationWarningsProps) {
  const { meaning_preservation, preserved_elements, flagged_elements } = report
  const meta = STATUS_META[meaning_preservation.status]

  return (
    <div
      role={meaning_preservation.status === 'review' ? 'alert' : 'status'}
      className={joinClasses(
        'animate-spring-enter rounded-xl border p-3.5 text-xs',
        meta.containerClass,
      )}
    >
      <div className="flex items-center gap-2 font-semibold">
        <StatusIcon status={meaning_preservation.status} />
        <span>{meta.label}</span>
      </div>

      {meaning_preservation.warnings.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed">
          {meaning_preservation.warnings.map((warning, idx) => (
            <li key={`${warning}-${idx}`}>{warning}</li>
          ))}
        </ul>
      )}

      {preserved_elements.length > 0 && (
        <p className="mt-2 opacity-90">
          <span className="font-medium">Verified intact:</span>{' '}
          {preserved_elements.join(', ')}
        </p>
      )}

      {flagged_elements.length > 0 && (
        <p className="mt-1 opacity-90">
          <span className="font-medium">Flagged tokens:</span>{' '}
          {flagged_elements.join(', ')}
        </p>
      )}

      {meaning_preservation.assessment_note && (
        <p className="mt-2 text-[11px] opacity-75">
          {meaning_preservation.assessment_note}
        </p>
      )}
    </div>
  )
}
