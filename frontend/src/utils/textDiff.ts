import type {
  DiffChangeHunk,
  DiffSegment,
  DiffSegmentType,
  DiffStatistics,
  TextDiffResult,
} from '../types/textDiff.ts'

/**
 * Unicode-aware lossless tokenizer.
 *
 * Token classes:
 * 1. Line breaks (\r\n, \n, \r) kept separate so paragraph breaks remain distinct.
 * 2. Horizontal whitespace runs ([ \t\f\v]+) kept intact.
 * 3. Word/identifier/number tokens supporting Unicode letters + combining marks
 *    (e.g., Bengali/Devanagari vowel signs), underscores, contractions (' / ’),
 *    internal hyphens (-), and numeric separators (18.5, 20,000).
 * 4. Single-codepoint fallback ([\s\S]) for punctuation and symbols.
 *
 * Invariant: tokenizeText(text).join('') === text for every string.
 */
const TOKEN_REGEX =
  /\r\n|\n|\r|[ \t\f\v]+|[\p{L}\p{M}\p{N}_]+(?:(?:['’-]|(?<=\d)[.,](?=\d))[\p{L}\p{M}\p{N}_]+)*|[\s\S]/gu

const WORD_TOKEN_CHECK_REGEX = /[\p{L}\p{M}\p{N}]/u

export function tokenizeText(text: string): string[] {
  if (text.length === 0) {
    return []
  }
  return text.match(TOKEN_REGEX) ?? []
}

/**
 * Consistent word-counting rule used across diff statistics:
 * Counts tokens from `tokenizeText` that contain at least one Unicode letter,
 * combining mark, or digit. Punctuation and whitespace tokens are excluded so:
 *   originalWordCount - wordsRemoved + wordsAdded === improvedWordCount
 * always holds exactly.
 */
export function countDiffWords(text: string): number {
  const tokens = tokenizeText(text)
  let count = 0
  for (const token of tokens) {
    if (WORD_TOKEN_CHECK_REGEX.test(token)) {
      count += 1
    }
  }
  return count
}

interface RawOp {
  type: DiffSegmentType
  value: string
}

/**
 * Find the middle snake for Myers linear-space O((N+M)D) diff algorithm.
 */
function findMiddleSnake(
  a: string[],
  aStart: number,
  aEnd: number,
  b: string[],
  bStart: number,
  bEnd: number,
): { x: number; y: number; u: number; v: number } {
  const n = aEnd - aStart
  const m = bEnd - bStart
  const maxD = Math.ceil((n + m) / 2)
  const delta = n - m
  const odd = (delta & 1) !== 0
  const offset = maxD + 1
  const size = 2 * maxD + 3

  const vf = new Int32Array(size)
  const vb = new Int32Array(size)
  vf.fill(-1)
  vb.fill(-1)
  vf[offset + 1] = 0
  vb[offset + 1] = 0

  for (let d = 0; d <= maxD; d++) {
    // Forward pass
    for (let k = -d; k <= d; k += 2) {
      const kIdx = offset + k
      let x: number
      if (k === -d || (k !== d && vf[kIdx - 1] < vf[kIdx + 1])) {
        x = vf[kIdx + 1]
      } else {
        x = vf[kIdx - 1] + 1
      }
      let y = x - k
      const startX = x
      const startY = y

      while (x < n && y < m && a[aStart + x] === b[bStart + y]) {
        x += 1
        y += 1
      }
      vf[kIdx] = x

      if (odd && k >= delta - (d - 1) && k <= delta + (d - 1)) {
        const revK = delta - k
        if (x + vb[offset + revK] >= n) {
          return {
            x: aStart + startX,
            y: bStart + startY,
            u: aStart + x,
            v: bStart + y,
          }
        }
      }
    }

    // Backward pass
    for (let k = -d; k <= d; k += 2) {
      const kIdx = offset + k
      let xRev: number
      if (k === -d || (k !== d && vb[kIdx - 1] < vb[kIdx + 1])) {
        xRev = vb[kIdx + 1]
      } else {
        xRev = vb[kIdx - 1] + 1
      }
      let yRev = xRev - k
      const endX = n - xRev
      const endY = m - yRev

      while (
        xRev < n &&
        yRev < m &&
        a[aStart + (n - 1 - xRev)] === b[bStart + (m - 1 - yRev)]
      ) {
        xRev += 1
        yRev += 1
      }
      vb[kIdx] = xRev

      if (!odd && delta - k >= -d && delta - k <= d) {
        const fwdK = delta - k
        if (vf[offset + fwdK] + xRev >= n) {
          return {
            x: aStart + (n - xRev),
            y: bStart + (m - yRev),
            u: aStart + endX,
            v: bStart + endY,
          }
        }
      }
    }
  }

  return { x: aStart, y: bStart, u: aStart, v: bStart }
}

function myersDiffRange(
  a: string[],
  aStart: number,
  aEnd: number,
  b: string[],
  bStart: number,
  bEnd: number,
  ops: RawOp[],
): void {
  // Trim common prefix and suffix in O(min(N, M))
  while (aStart < aEnd && bStart < bEnd && a[aStart] === b[bStart]) {
    ops.push({ type: 'unchanged', value: a[aStart] })
    aStart += 1
    bStart += 1
  }

  const suffixOps: string[] = []
  while (aStart < aEnd && bStart < bEnd && a[aEnd - 1] === b[bEnd - 1]) {
    suffixOps.push(a[aEnd - 1])
    aEnd -= 1
    bEnd -= 1
  }

  if (aStart === aEnd) {
    for (let j = bStart; j < bEnd; j++) {
      ops.push({ type: 'added', value: b[j] })
    }
  } else if (bStart === bEnd) {
    for (let i = aStart; i < aEnd; i++) {
      ops.push({ type: 'removed', value: a[i] })
    }
  } else {
    const snake = findMiddleSnake(a, aStart, aEnd, b, bStart, bEnd)
    myersDiffRange(a, aStart, snake.x, b, bStart, snake.y, ops)
    for (let i = snake.x; i < snake.u; i++) {
      ops.push({ type: 'unchanged', value: a[i] })
    }
    myersDiffRange(a, snake.u, aEnd, b, snake.v, bEnd, ops)
  }

  for (let i = suffixOps.length - 1; i >= 0; i--) {
    ops.push({ type: 'unchanged', value: suffixOps[i] })
  }
}

const HORIZONTAL_WHITESPACE_RE = /^[ \t]+$/

/**
 * Bridge horizontal whitespace tokens that sit directly between two edit tokens
 * so multi-word phrase edits stay visually contiguous instead of fragmenting at
 * every space. Rebuilding invariants remain exact because the same whitespace
 * is placed in both `removed` and `added`.
 */
function coalesceWhitespaceBridgedOps(ops: RawOp[]): RawOp[] {
  const result: RawOp[] = []
  for (let i = 0; i < ops.length; i++) {
    const current = ops[i]
    const prev = result[result.length - 1]
    const next = ops[i + 1]

    if (
      current.type === 'unchanged' &&
      HORIZONTAL_WHITESPACE_RE.test(current.value) &&
      prev !== undefined &&
      prev.type !== 'unchanged' &&
      next !== undefined &&
      next.type !== 'unchanged'
    ) {
      result.push({ type: 'removed', value: current.value })
      result.push({ type: 'added', value: current.value })
    } else {
      result.push(current)
    }
  }
  return result
}

/**
 * Normalize contiguous edit runs so all removals precede additions within each
 * hunk and adjacent same-type segments are merged cleanly.
 */
function buildSegmentsAndHunks(rawOps: RawOp[]): {
  segments: DiffSegment[]
  changes: DiffChangeHunk[]
} {
  const ops = coalesceWhitespaceBridgedOps(rawOps)
  const segments: DiffSegment[] = []
  const changes: DiffChangeHunk[] = []

  let i = 0
  while (i < ops.length) {
    if (ops[i].type === 'unchanged') {
      let unchangedText = ''
      while (i < ops.length && ops[i].type === 'unchanged') {
        unchangedText += ops[i].value
        i += 1
      }
      segments.push({
        value: unchangedText,
        type: 'unchanged',
        changeIndex: null,
      })
      continue
    }

    let removedText = ''
    let addedText = ''
    while (i < ops.length && ops[i].type !== 'unchanged') {
      if (ops[i].type === 'removed') {
        removedText += ops[i].value
      } else {
        addedText += ops[i].value
      }
      i += 1
    }

    const changeIndex = changes.length
    changes.push({
      index: changeIndex,
      removedText,
      addedText,
    })

    if (removedText.length > 0) {
      segments.push({
        value: removedText,
        type: 'removed',
        changeIndex,
      })
    }
    if (addedText.length > 0) {
      segments.push({
        value: addedText,
        type: 'added',
        changeIndex,
      })
    }
  }

  return { segments, changes }
}

/**
 * Compute lossless word-level Myers diff between `originalText` and `improvedText`.
 *
 * Guarantees:
 * - Concatenating `unchanged` + `removed` segments === `originalText`
 * - Concatenating `unchanged` + `added` segments === `improvedText`
 */
export function computeTextDiff(
  originalText: string,
  improvedText: string,
): TextDiffResult {
  if (originalText === improvedText) {
    const wordCount = countDiffWords(originalText)
    const charCount = originalText.length
    return {
      hasChanges: false,
      segments:
        originalText.length > 0
          ? [{ value: originalText, type: 'unchanged', changeIndex: null }]
          : [],
      changes: [],
      statistics: {
        originalWordCount: wordCount,
        improvedWordCount: wordCount,
        wordsAdded: 0,
        wordsRemoved: 0,
        originalCharCount: charCount,
        improvedCharCount: charCount,
        charsAdded: 0,
        charsRemoved: 0,
        changedSegmentCount: 0,
      },
    }
  }

  const originalTokens = tokenizeText(originalText)
  const improvedTokens = tokenizeText(improvedText)

  const rawOps: RawOp[] = []
  myersDiffRange(
    originalTokens,
    0,
    originalTokens.length,
    improvedTokens,
    0,
    improvedTokens.length,
    rawOps,
  )

  const { segments, changes } = buildSegmentsAndHunks(rawOps)

  let wordsAdded = 0
  let wordsRemoved = 0
  let charsAdded = 0
  let charsRemoved = 0

  for (const segment of segments) {
    if (segment.type === 'added') {
      wordsAdded += countDiffWords(segment.value)
      charsAdded += segment.value.length
    } else if (segment.type === 'removed') {
      wordsRemoved += countDiffWords(segment.value)
      charsRemoved += segment.value.length
    }
  }

  const statistics: DiffStatistics = {
    originalWordCount: countDiffWords(originalText),
    improvedWordCount: countDiffWords(improvedText),
    wordsAdded,
    wordsRemoved,
    originalCharCount: originalText.length,
    improvedCharCount: improvedText.length,
    charsAdded,
    charsRemoved,
    changedSegmentCount: changes.length,
  }

  return {
    hasChanges: changes.length > 0,
    segments,
    changes,
    statistics,
  }
}

export function reconstructOriginal(segments: readonly DiffSegment[]): string {
  return segments
    .filter((segment) => segment.type === 'unchanged' || segment.type === 'removed')
    .map((segment) => segment.value)
    .join('')
}

export function reconstructImproved(segments: readonly DiffSegment[]): string {
  return segments
    .filter((segment) => segment.type === 'unchanged' || segment.type === 'added')
    .map((segment) => segment.value)
    .join('')
}
