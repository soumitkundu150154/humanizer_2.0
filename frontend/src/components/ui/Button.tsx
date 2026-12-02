import { Loader2 } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { joinClasses } from '../../utils/cn'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  isLoading?: boolean
  children: ReactNode
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: [
    'border border-indigo-500/80 bg-gradient-to-b from-indigo-500 to-indigo-600 text-white',
    'shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_6px_18px_-6px_rgba(79,70,229,0.55)]',
    'hover:from-indigo-500 hover:to-indigo-700 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_10px_22px_-6px_rgba(79,70,229,0.62)]',
    'dark:border-indigo-400/40 dark:from-indigo-500 dark:to-indigo-600 dark:hover:from-indigo-400 dark:hover:to-indigo-500',
  ].join(' '),
  secondary: [
    'border border-zinc-200/90 bg-white/75 text-zinc-800 backdrop-blur-md',
    'shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_1px_2px_rgba(15,23,42,0.04)]',
    'hover:bg-white hover:border-zinc-300',
    'dark:border-white/10 dark:bg-zinc-900/70 dark:text-zinc-100',
    'dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] dark:hover:bg-zinc-800/80 dark:hover:border-white/15',
  ].join(' '),
  ghost:
    'bg-transparent text-zinc-600 border border-transparent hover:bg-zinc-900/5 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/6 dark:hover:text-zinc-100',
  danger:
    'bg-rose-50/85 text-rose-700 border border-rose-200/80 hover:bg-rose-100/90 dark:bg-rose-950/45 dark:text-rose-300 dark:border-rose-800/60 dark:hover:bg-rose-950/75',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2.5 text-sm gap-2',
}

export function Button({
  variant = 'secondary',
  size = 'md',
  isLoading = false,
  disabled,
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={joinClasses(
        'spring-press inline-flex items-center justify-center rounded-xl font-medium',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:focus-visible:outline-indigo-400',
        'disabled:cursor-not-allowed disabled:opacity-55',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...rest}
    >
      {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}
