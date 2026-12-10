import { AlertCircle, Eraser } from 'lucide-react'
import type { KeyboardEvent } from 'react'
import { joinClasses } from '../../utils/cn'
import { MAX_INPUT_CHARACTERS, countWords } from '../../utils/writingOptions'
import { Button } from '../ui/Button'
import { CopyButton } from '../ui/CopyButton'
import { TiltCard } from '../ui/TiltCard'

interface WritingEditorProps {
  value: string
  onChange: (nextValue: string) => void
  onClear: () => void
  onQuickSubmit?: () => void
  disabled?: boolean
}

export function WritingEditor({
  value,
  onChange,
  onClear,
  onQuickSubmit,
  disabled = false,
}: WritingEditorProps) {
  const characterCount = value.length
  const wordCount = countWords(value)
  const trimmedLength = value.trim().length
  const isOverLimit = trimmedLength > MAX_INPUT_CHARACTERS
  const isNearLimit =
    !isOverLimit && characterCount >= Math.floor(MAX_INPUT_CHARACTERS * 0.9)

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && onQuickSubmit) {
      event.preventDefault()
      onQuickSubmit()
    }
  }

  return (
    <TiltCard maxTilt={0.85} className="liquid-glass overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between border-b border-zinc-200/70 px-4 py-3.5 dark:border-indigo-200/10">
        <div>
          <label
            htmlFor="source-text-editor"
            className="text-sm font-semibold tracking-[-0.01em] text-zinc-900 dark:text-slate-100"
          >
            Original Draft
          </label>
          <p className="text-xs text-zinc-500 dark:text-slate-400">
            Write or paste your text below. Press Ctrl+Enter to refine quickly.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <CopyButton
            text={value}
            label="Copy"
            ariaLabel="Copy original draft text"
            disabled={disabled}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            disabled={disabled || characterCount === 0}
            aria-label="Clear editor text"
          >
            <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
            Clear
          </Button>
        </div>
      </div>

      <div className="p-4">
        <textarea
          id="source-text-editor"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          rows={11}
          aria-invalid={isOverLimit}
          aria-describedby="editor-metrics editor-limit-error"
          placeholder="Paste or write your draft here. Humanly AI refines clarity, sentence flow, and tone while preserving your meaning, numbers, and citations..."
          className={joinClasses(
            'block w-full resize-y rounded-xl border px-3.5 py-3 text-sm leading-relaxed text-zinc-900 transition-all duration-200 placeholder:text-zinc-400',
            'bg-white/65 shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] focus:bg-white/95 focus:outline-none focus:ring-2',
            'dark:bg-slate-950/55 dark:text-slate-100 dark:placeholder:text-slate-500 dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)] dark:focus:bg-slate-950/80',
            'disabled:cursor-not-allowed disabled:opacity-65',
            isOverLimit
              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-600'
              : 'border-zinc-200/90 focus:border-indigo-500/80 focus:ring-indigo-500/25 dark:border-indigo-200/12 dark:focus:border-indigo-400/60',
          )}
        />

        <div
          id="editor-metrics"
          className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-slate-400"
        >
          <span className="tabular-nums">
            {wordCount === 0
              ? 'Empty draft — enter text to begin'
              : `${wordCount.toLocaleString()} ${wordCount === 1 ? 'word' : 'words'}`}
          </span>

          <span
            className={joinClasses(
              'font-mono tabular-nums',
              isOverLimit && 'font-semibold text-rose-600 dark:text-rose-400',
              isNearLimit && 'text-amber-600 dark:text-amber-400',
            )}
          >
            {characterCount.toLocaleString()} / {MAX_INPUT_CHARACTERS.toLocaleString()}{' '}
            characters
          </span>
        </div>

        {isOverLimit && (
          <div
            id="editor-limit-error"
            role="alert"
            className="animate-spring-enter mt-2.5 flex items-center gap-2 rounded-xl border border-rose-200/90 bg-rose-50/85 px-3 py-2 text-xs text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/45 dark:text-rose-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Your draft exceeds the {MAX_INPUT_CHARACTERS.toLocaleString()}-character
              maximum by {(trimmedLength - MAX_INPUT_CHARACTERS).toLocaleString()}{' '}
              characters. Shorten the text before submitting.
            </span>
          </div>
        )}
      </div>
    </TiltCard>
  )
}
