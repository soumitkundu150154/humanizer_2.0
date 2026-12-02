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
  info: 'border-zinc-200/90 bg-white/70 text-zinc-800 backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/65 dark:text-zinc-200',
  success:
    'border-emerald-200/90 bg-emerald-50/80 text-emerald-900 backdrop-blur-md dark:border-emerald-800/60 dark:bg-emerald-950/45 dark:text-emerald-200',
  warning:
    'border-amber-200/90 bg-amber-50/80 text-amber-900 backdrop-blur-md dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-200',
  error:
    'border-rose-200/90 bg-rose-50/80 text-rose-900 backdrop-blur-md dark:border-rose-800/60 dark:bg-rose-950/45 dark:text-rose-200',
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
        'animate-spring-enter flex items-start gap-3 rounded-xl border px-3.5 py-3 text-sm shadow-2xs',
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
          className="spring-press rounded-lg p-1 opacity-70 hover:bg-black/5 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:hover:bg-white/10"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
