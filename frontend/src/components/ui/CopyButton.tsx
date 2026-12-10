import { Check, Copy } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { joinClasses } from '../../utils/cn'

interface CopyButtonProps {
  text: string
  label?: string
  copiedLabel?: string
  ariaLabel?: string
  disabled?: boolean
  className?: string
}

export function CopyButton({
  text,
  label = 'Copy',
  copiedLabel = 'Copied',
  ariaLabel,
  disabled = false,
  className,
}: CopyButtonProps) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle')
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
    }
  }, [])

  const handleCopy = async () => {
    if (!text) return
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
    }

    try {
      await navigator.clipboard.writeText(text)
      setStatus('copied')
    } catch {
      setStatus('error')
    }

    timerRef.current = window.setTimeout(() => {
      setStatus('idle')
      timerRef.current = null
    }, 2200)
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      disabled={disabled || text.length === 0}
      aria-label={ariaLabel ?? `${label} text`}
      className={joinClasses(
        'spring-press inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500',
        'disabled:pointer-events-none disabled:opacity-40',
        status === 'copied'
          ? 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
          : status === 'error'
            ? 'bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
            : 'text-zinc-600 hover:bg-zinc-900/5 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-zinc-100',
        className,
      )}
    >
      {status === 'copied' ? (
        <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : (
        <Copy className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span>
        {status === 'copied'
          ? copiedLabel
          : status === 'error'
            ? 'Copy blocked'
            : label}
      </span>
    </button>
  )
}
