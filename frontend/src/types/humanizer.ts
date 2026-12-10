export type WritingStyle =
  | 'academic'
  | 'professional'
  | 'conversational'
  | 'simple'
  | 'technical'

export type HumanizeIntensity = 'light' | 'moderate' | 'strong'

export type PreservationStatus = 'passed' | 'review' | 'unavailable'

export type EvaluationStatus = 'completed' | 'unavailable'

export type RewriteMode = 'humanize' | 'shorten' | 'workflow'

export type WorkflowStepKey =
  | 'compress'
  | 'compare_initial'
  | 'humanize'
  | 'compare_final'

export type WorkflowStepStatus = 'pending' | 'running' | 'completed' | 'failed'

export interface WorkflowStepState {
  key: WorkflowStepKey
  stepNumber: 1 | 2 | 3 | 4
  title: string
  description: string
  status: WorkflowStepStatus
  errorMessage?: string | null
}

export interface WorkflowPipelineState {
  originalText: string
  style: WritingStyle
  shortenLevel: ShortenLevel
  intensity: HumanizeIntensity
  steps: WorkflowStepState[]
  compressedResult: ShortenResponse | null
  initialComparison: MeaningMatchResponse | null
  humanizedResult: HumanizeResponse | null
  finalComparison: MeaningMatchResponse | null
  isRunning: boolean
  isComplete: boolean
}

export type ResultTab = 'result' | 'comparison' | 'analysis'

export type ShortenLevel = 'light' | 'moderate' | 'concise'

export type MeaningMatchVerdict =
  | 'same_meaning_shorter'
  | 'same_meaning_similar_length'
  | 'same_meaning_longer'
  | 'partially_similar'
  | 'different_meaning'

export interface HumanizeRequest {
  text: string
  style: WritingStyle
  intensity: HumanizeIntensity
  preserve_meaning: boolean
  preserve_citations: boolean
  include_analysis: boolean
  include_alternatives: boolean
  alternative_count: number
}

export interface WordCount {
  original: number
  rewritten: number
}

export interface AnalysisDimension {
  score: number | null
  observation: string
}

export interface RepetitionFinding {
  detected: boolean
  examples: string[]
}

export interface WritingAnalysis {
  clarity: AnalysisDimension
  readability: AnalysisDimension
  sentence_structure: AnalysisDimension
  flow: AnalysisDimension
  conciseness: AnalysisDimension
  grammar_and_expression: AnalysisDimension
  tone_consistency: AnalysisDimension
  repetition: RepetitionFinding
  improvement_opportunities: string[]
  editorial_note?: string
}

export interface MeaningPreservationResult {
  status: PreservationStatus
  warnings: string[]
  assessment_note?: string
}

export interface PreservationReport {
  meaning_preservation: MeaningPreservationResult
  preserved_elements: string[]
  flagged_elements: string[]
}

export interface QualityDimensionScore {
  before: number
  after: number
  improvement: number
}

export interface QualityEvaluationDimensions {
  clarity: QualityDimensionScore
  readability: QualityDimensionScore
  sentence_flow: QualityDimensionScore
  conciseness: QualityDimensionScore
  tone_consistency: QualityDimensionScore
  grammar_and_expression: QualityDimensionScore
}

export interface QualityReport {
  status: EvaluationStatus
  dimensions?: QualityEvaluationDimensions | null
  overall_assessment: string
  main_improvements: string[]
  remaining_suggestions: string[]
  preservation_warnings: string[]
  disclaimer?: string
}

export interface AlternativeRewrite {
  rewritten_text: string
  approach: string
  word_count: number
  preservation_status: PreservationStatus
  preservation_warnings: string[]
}

export interface MeaningMatchRequest {
  text_a: string
  text_b: string
  preserve_citations: boolean
}

export interface MeaningMatchResponse {
  success: boolean
  text_a: string
  text_b: string
  verdict: MeaningMatchVerdict
  verdict_label: string
  is_same_meaning: boolean
  is_shorter: boolean
  meaning_similarity_score: number
  word_count_a: number
  word_count_b: number
  word_delta: number
  char_count_a: number
  char_count_b: number
  length_change_percent: number
  verdict_summary: string
  shared_core_points: string[]
  key_differences: string[]
  preservation_report: PreservationReport
  disclaimer?: string
}

export interface ShortenRequest {
  text: string
  style: WritingStyle
  shorten_level: ShortenLevel
  preserve_meaning: boolean
  preserve_citations: boolean
  compare_meaning: boolean
}

export interface WorkflowRequest {
  text: string
  style: WritingStyle
  shorten_level: ShortenLevel
  intensity: HumanizeIntensity
  preserve_meaning: boolean
  preserve_citations: boolean
}

export interface ShortenResponse {
  success: boolean
  original_text: string
  rewritten_text: string
  style: WritingStyle
  shorten_level: ShortenLevel
  word_count: WordCount
  length_change_percent: number
  changes_summary?: string[] | null
  preservation_report?: PreservationReport | null
  meaning_match?: MeaningMatchResponse | null
}

export interface HumanizeResponse {
  success: boolean
  original_text: string
  rewritten_text: string
  style: WritingStyle
  word_count: WordCount
  changes_summary?: string[] | null
  analysis?: WritingAnalysis | null
  preservation_report?: PreservationReport | null
  quality_report?: QualityReport | null
  alternatives?: AlternativeRewrite[] | null
  shorten_level?: ShortenLevel | null
  length_change_percent?: number | null
  meaning_match?: MeaningMatchResponse | null
}

export interface ValidationFieldError {
  field?: string
  message?: string
  type?: string
}

export interface ApiErrorEnvelope {
  success: false
  error: {
    code: string
    message: string
    status_code: number
    details?: ValidationFieldError[] | Record<string, unknown> | string | null
  }
}
