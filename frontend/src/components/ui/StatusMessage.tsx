import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react'
import { joinClasses } from '../../utils/cn'

type MessageVariant = 'info' | 'success' | 'warning' | 'error'

interface StatusMessageProps {
  variant: MessageVariant
  title: string
  message?: string
  details?: string[]
  onDismiss?: () => void
  className?: string
}

const VARIANT_STYLES: Record<MessageVariant, string> = {
  info: 'border-zinc-200 bg-zinc-50 text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200',
  success:
    'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200',
  warning:
    'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200',
  error:
    'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200',
}

function VariantIcon({ variant }: { variant: MessageVariant }) {
  switch (variant) {
    case 'success':
      return (
        <CheckCircle2
          className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
          aria-hidden="true"
        />
      )
    case 'warning':
      return (
        <AlertTriangle
          className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
          aria-hidden="true"
        />
      )
    case 'error':
      return (
        <AlertCircle
          className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
          aria-hidden="true"
        />
      )
    case 'info':
      return (
        <Info
          className="h-4 w-4 shrink-0 text-zinc-500 dark:text-zinc-400"
          aria-hidden="true"
        />
      )
  }
}

export function StatusMessage({
  variant,
  title,
  message,
  details,
  onDismiss,
  className,
}: StatusMessageProps) {
  const role = variant === 'error' || variant === 'warning' ? 'alert' : 'status'

  return (
    <div
      role={role}
      className={joinClasses(
        'flex items-start gap-3 rounded-lg border px-3.5 py-3 text-sm',
        VARIANT_STYLES[variant],
        className,
      )}
    >
      <div className="mt-0.5">
        <VariantIcon variant={variant} />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-medium leading-snug">{title}</p>
        {message && (
          <p className="text-xs leading-relaxed opacity-90">{message}</p>
        )}
        {details && details.length > 0 && (
          <ul className="list-disc space-y-0.5 pl-4 text-xs opacity-90">
            {details.map((detail, idx) => (
              <li key={`${detail}-${idx}`}>{detail}</li>
            ))}
          </ul>
        )}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="rounded p-1 opacity-70 transition hover:opacity-100 focus-visible:outline-2 focus-visible:outline-indigo-600"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
