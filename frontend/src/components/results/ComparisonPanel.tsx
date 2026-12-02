import { ArrowLeftRight } from 'lucide-react'
import { countWords } from '../../utils/writingOptions'

interface ComparisonPanelProps {
  originalText: string
  rewrittenText: string
  versionLabel: string
}

export function ComparisonPanel({
  originalText,
  rewrittenText,
  versionLabel,
}: ComparisonPanelProps) {
  const originalWords = countWords(originalText)
  const rewrittenWords = countWords(rewrittenText)

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/50 dark:text-zinc-400">
        <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-300">
          <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
          Side-by-side comparison
        </span>
        <span>
          Review edits against your original intent — not every wording change is
          automatically preferable.
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section
          aria-label="Original version"
          className="flex flex-col rounded-lg border border-zinc-200 bg-zinc-50/60 dark:border-zinc-800 dark:bg-zinc-950/60"
        >
          <div className="flex items-center justify-between border-b border-zinc-200 px-3.5 py-2.5 text-xs dark:border-zinc-800">
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">
              Original Version
            </span>
            <span className="font-mono text-zinc-500 dark:text-zinc-400">
              {originalWords} {originalWords === 1 ? 'word' : 'words'}
            </span>
          </div>
          <div className="max-h-96 overflow-y-auto whitespace-pre-wrap p-3.5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
            {originalText}
          </div>
        </section>

        <section
          aria-label="Improved version"
          className="flex flex-col rounded-lg border border-indigo-200 bg-indigo-50/20 dark:border-indigo-900/60 dark:bg-indigo-950/15"
        >
          <div className="flex items-center justify-between border-b border-indigo-200 px-3.5 py-2.5 text-xs dark:border-indigo-900/60">
            <span className="font-semibold text-indigo-900 dark:text-indigo-200">
              {versionLabel}
            </span>
            <span className="font-mono text-indigo-700 dark:text-indigo-300">
              {rewrittenWords} {rewrittenWords === 1 ? 'word' : 'words'}
            </span>
          </div>
          <div className="max-h-96 overflow-y-auto whitespace-pre-wrap p-3.5 text-sm leading-relaxed text-zinc-900 dark:text-zinc-100">
            {rewrittenText}
          </div>
        </section>
      </div>
    </div>
  )
}
