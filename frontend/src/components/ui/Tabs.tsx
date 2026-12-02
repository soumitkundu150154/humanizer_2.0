import type { KeyboardEvent, ReactNode } from 'react'
import { joinClasses } from '../../utils/cn'

export interface TabItem<T extends string> {
  id: T
  label: string
  badge?: string
  icon?: ReactNode
}

interface TabsProps<T extends string> {
  tabs: readonly TabItem<T>[]
  activeTab: T
  onChange: (tabId: T) => void
  ariaLabel: string
}

export function Tabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  ariaLabel,
}: TabsProps<T>) {
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      const next = tabs[(index + 1) % tabs.length]
      if (next) onChange(next.id)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      const prev = tabs[(index - 1 + tabs.length) % tabs.length]
      if (prev) onChange(prev.id)
    }
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="liquid-glass-subtle inline-flex w-full flex-wrap gap-1 rounded-xl p-1"
    >
      {tabs.map((tab, index) => {
        const isSelected = tab.id === activeTab
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={isSelected}
            aria-controls={`tabpanel-${tab.id}`}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={joinClasses(
              'spring-press inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium sm:text-sm',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600',
              isSelected
                ? 'bg-white text-zinc-900 shadow-[0_1px_3px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] dark:bg-zinc-800/90 dark:text-zinc-100 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_2px_6px_rgba(0,0,0,0.3)]'
                : 'text-zinc-600 hover:bg-white/50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-200',
            )}
          >
            {tab.icon}
            <span className="whitespace-nowrap">{tab.label}</span>
            {tab.badge && (
              <span
                className={joinClasses(
                  'rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none',
                  isSelected
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                    : 'bg-zinc-200/70 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
                )}
              >
                {tab.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
