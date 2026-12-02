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
      className="flex flex-wrap gap-1 border-b border-zinc-200 dark:border-zinc-800"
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
              'inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600',
              isSelected
                ? 'border-indigo-600 text-indigo-700 dark:border-indigo-400 dark:text-indigo-300'
                : 'border-transparent text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200',
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge && (
              <span
                className={joinClasses(
                  'rounded-full px-1.5 py-0.5 text-[11px] font-medium leading-none',
                  isSelected
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                    : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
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
