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
    'border border-indigo-400/40 bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-600 text-white',
    'shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_8px_22px_-6px_rgba(99,102,241,0.65)]',
    'hover:from-indigo-400 hover:via-violet-500 hover:to-indigo-500 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_12px_26px_-6px_rgba(124,58,237,0.7)]',
  ].join(' '),
  secondary: [
    'border border-zinc-200/90 bg-white/75 text-zinc-800 backdrop-blur-md',
    'shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_1px_2px_rgba(15,23,42,0.04)]',
    'hover:bg-white hover:border-zinc-300',
    'dark:border-indigo-300/15 dark:bg-slate-900/65 dark:text-slate-100',
    'dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] dark:hover:bg-slate-800/75 dark:hover:border-indigo-300/25',
  ].join(' '),
  ghost:
    'bg-transparent text-zinc-600 border border-transparent hover:bg-zinc-900/5 hover:text-zinc-900 dark:text-slate-400 dark:hover:bg-white/8 dark:hover:text-slate-100',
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
