export type WritingStyle =
  | 'academic'
  | 'professional'
  | 'conversational'
  | 'simple'
  | 'technical'

export type HumanizeIntensity = 'light' | 'moderate' | 'strong'

export type PreservationStatus = 'passed' | 'review' | 'unavailable'

export type EvaluationStatus = 'completed' | 'unavailable'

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
