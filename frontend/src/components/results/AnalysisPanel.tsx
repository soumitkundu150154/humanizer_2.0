import { BarChart3, Info, Repeat } from 'lucide-react'
import type {
  QualityDimensionScore,
  QualityReport,
  WritingAnalysis,
} from '../../types/humanizer'
import { joinClasses } from '../../utils/cn'
import { formatSignedDelta } from '../../utils/writingOptions'
import { ProgressIndicator } from '../ui/ProgressIndicator'
import { StatusMessage } from '../ui/StatusMessage'

interface AnalysisPanelProps {
  analysis?: WritingAnalysis | null
  qualityReport?: QualityReport | null
}

const QUALITY_DIMENSION_LABELS: ReadonlyArray<{
  key: keyof NonNullable<QualityReport['dimensions']>
  label: string
}> = [
  { key: 'clarity', label: 'Clarity' },
  { key: 'readability', label: 'Readability' },
  { key: 'sentence_flow', label: 'Sentence Flow' },
  { key: 'conciseness', label: 'Conciseness' },
  { key: 'tone_consistency', label: 'Tone Consistency' },
  { key: 'grammar_and_expression', label: 'Grammar & Expression' },
]

function DeltaBadge({ score }: { score: QualityDimensionScore }) {
  const deltaText = formatSignedDelta(score.improvement)
  return (
    <span
      className={joinClasses(
        'inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[11px] font-medium',
        score.improvement > 0
          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
          : score.improvement < 0
            ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
            : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
      )}
    >
      {deltaText}
    </span>
  )
}

export function AnalysisPanel({ analysis, qualityReport }: AnalysisPanelProps) {
  if (!analysis && !qualityReport) {
    return (
      <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50/50 p-6 text-center dark:border-zinc-700 dark:bg-zinc-950/40">
        <BarChart3
          className="mx-auto h-7 w-7 text-zinc-400 dark:text-zinc-500"
          aria-hidden="true"
        />
        <h3 className="mt-2 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
          Writing analysis was not requested for this run
        </h3>
        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          Enable <span className="font-medium">Include writing analysis & quality evaluation</span>{' '}
          under Advanced Intelligence Options and click <span className="font-medium">Rewrite again</span>{' '}
          to inspect pre-rewrite diagnostics and before/after quality estimates.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Quality Evaluation Section */}
      {qualityReport && (
        <section aria-label="Before and after quality evaluation" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Quality Evaluation (Before vs. After)
            </h3>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Editorial estimates only
            </span>
          </div>

          {qualityReport.status === 'unavailable' ? (
            <StatusMessage
              variant="warning"
              title="Quality evaluation unavailable"
              message={qualityReport.overall_assessment}
              details={qualityReport.preservation_warnings}
            />
          ) : (
            <div className="space-y-4 rounded-lg border border-zinc-200 bg-zinc-50/50 p-4 dark:border-zinc-800 dark:bg-zinc-950/40">
              <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                {qualityReport.overall_assessment}
              </p>

              {qualityReport.dimensions && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {QUALITY_DIMENSION_LABELS.map(({ key, label }) => {
                    const dim = qualityReport.dimensions?.[key]
                    if (!dim) return null
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                      >
                        <span className="font-medium text-zinc-800 dark:text-zinc-200">
                          {label}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-zinc-500 dark:text-zinc-400">
                            {dim.before} → {dim.after}
                          </span>
                          <DeltaBadge score={dim} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {qualityReport.main_improvements.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                      Main Improvements
                    </h4>
                    <ul className="list-disc space-y-1 pl-4 text-xs text-zinc-600 dark:text-zinc-400">
                      {qualityReport.main_improvements.map((item, idx) => (
                        <li key={`${item}-${idx}`}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {qualityReport.remaining_suggestions.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                      Remaining Suggestions
                    </h4>
                    <ul className="list-disc space-y-1 pl-4 text-xs text-zinc-600 dark:text-zinc-400">
                      {qualityReport.remaining_suggestions.map((item, idx) => (
                        <li key={`${item}-${idx}`}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {qualityReport.preservation_warnings.length > 0 && (
                <StatusMessage
                  variant="warning"
                  title="Preservation notes flagged during evaluation"
                  details={qualityReport.preservation_warnings}
                />
              )}

              {qualityReport.disclaimer && (
                <p className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{qualityReport.disclaimer}</span>
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {/* Pre-Rewrite Analysis Section */}
      {analysis && (
        <section aria-label="Original draft diagnostics" className="space-y-3">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Pre-Rewrite Draft Analysis
          </h3>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <ProgressIndicator
              label="Clarity"
              score={analysis.clarity.score}
              observation={analysis.clarity.observation}
            />
            <ProgressIndicator
              label="Readability"
              score={analysis.readability.score}
              observation={analysis.readability.observation}
            />
            <ProgressIndicator
              label="Sentence Structure"
              score={analysis.sentence_structure.score}
              observation={analysis.sentence_structure.observation}
            />
            <ProgressIndicator
              label="Flow"
              score={analysis.flow.score}
              observation={analysis.flow.observation}
            />
            <ProgressIndicator
              label="Conciseness"
              score={analysis.conciseness.score}
              observation={analysis.conciseness.observation}
            />
            <ProgressIndicator
              label="Grammar & Expression"
              score={analysis.grammar_and_expression.score}
              observation={analysis.grammar_and_expression.observation}
            />
            <ProgressIndicator
              label="Tone Consistency"
              score={analysis.tone_consistency.score}
              observation={analysis.tone_consistency.observation}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-900/60">
              <p className="flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-200">
                <Repeat className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                Repetition Check
              </p>
              <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                {analysis.repetition.detected
                  ? 'Repetitive phrasing detected:'
                  : 'No notable repetition detected.'}
              </p>
              {analysis.repetition.examples.length > 0 && (
                <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-zinc-600 dark:text-zinc-400">
                  {analysis.repetition.examples.map((example, idx) => (
                    <li key={`${example}-${idx}`}>“{example}”</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-900/60">
              <p className="font-semibold text-zinc-800 dark:text-zinc-200">
                Improvement Opportunities
              </p>
              {analysis.improvement_opportunities.length > 0 ? (
                <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-zinc-600 dark:text-zinc-400">
                  {analysis.improvement_opportunities.map((opp, idx) => (
                    <li key={`${opp}-${idx}`}>{opp}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                  No major structural issues flagged.
                </p>
              )}
            </div>
          </div>

          {analysis.editorial_note && (
            <p className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{analysis.editorial_note}</span>
            </p>
          )}
        </section>
      )}
    </div>
  )
}
