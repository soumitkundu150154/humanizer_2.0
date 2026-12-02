export type DiffSegmentType = 'unchanged' | 'added' | 'removed'

export interface DiffSegment {
  value: string
  type: DiffSegmentType
  /**
   * 0-based change hunk index for added/removed segments so UI navigation can
   * jump directly to the corresponding change. Null for unchanged segments.
   */
  changeIndex: number | null
}

export interface DiffChangeHunk {
  index: number
  removedText: string
  addedText: string
}

export interface DiffStatistics {
  originalWordCount: number
  improvedWordCount: number
  wordsAdded: number
  wordsRemoved: number
  originalCharCount: number
  improvedCharCount: number
  charsAdded: number
  charsRemoved: number
  changedSegmentCount: number
}

export interface TextDiffResult {
  hasChanges: boolean
  segments: DiffSegment[]
  changes: DiffChangeHunk[]
  statistics: DiffStatistics
}
