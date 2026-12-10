import type {
  HumanizeIntensity,
  ShortenLevel,
  WritingStyle,
} from '../types/humanizer'

export const MAX_INPUT_CHARACTERS = 20000

export interface WritingStyleOption {
  value: WritingStyle
  label: string
  description: string
}

export interface IntensityOption {
  value: HumanizeIntensity
  label: string
  description: string
}

export interface ShortenLevelOption {
  value: ShortenLevel
  label: string
  description: string
}

export const WRITING_STYLES: readonly WritingStyleOption[] = [
  {
    value: 'academic',
    label: 'Academic',
    description:
      'Formal, readable scholarly prose with logical transitions and preserved citations.',
  },
  {
    value: 'professional',
    label: 'Professional',
    description:
      'Clear, polished, workplace-ready communication without stiff legalese.',
  },
  {
    value: 'conversational',
    label: 'Conversational',
    description:
      'Natural, friendly, approachable flow without forced slang or clichés.',
  },
  {
    value: 'simple',
    label: 'Simple',
    description:
      'Plain, straightforward vocabulary with shorter, easy-to-follow sentences.',
  },
  {
    value: 'technical',
    label: 'Technical',
    description:
      'Maintains domain terminology, formulas, code, and numeric precision.',
  },
] as const

export const INTENSITY_LEVELS: readonly IntensityOption[] = [
  {
    value: 'light',
    label: 'Light',
    description:
      'Minimal edits to fix awkward phrasing while keeping your original structure.',
  },
  {
    value: 'moderate',
    label: 'Moderate',
    description:
      'Refines sentence flow, transitions, and clarity while preserving structure.',
  },
  {
    value: 'strong',
    label: 'Strong',
    description:
      'Substantially restructures sentences for flow while keeping all core facts.',
  },
] as const

export const SHORTEN_LEVELS: readonly ShortenLevelOption[] = [
  {
    value: 'light',
    label: 'Light (~25%)',
    description:
      'Trims filler and wordiness while preserving nearly all supporting details.',
  },
  {
    value: 'moderate',
    label: 'Moderate (~45%)',
    description:
      'Condenses verbose clauses and tightens structure while keeping key meaning.',
  },
  {
    value: 'concise',
    label: 'Concise (~65%)',
    description:
      'Distills the draft down to its essential core message with maximum brevity.',
  },
] as const

export function countWords(text: string): number {
  const trimmed = text.trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
}

export function formatSignedDelta(delta: number): string {
  if (delta > 0) {
    return `+${delta}`
  }
  return String(delta)
}
