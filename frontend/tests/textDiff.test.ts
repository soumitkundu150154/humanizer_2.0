import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { TextDiffResult } from '../src/types/textDiff.ts'
import {
  computeTextDiff,
  reconstructImproved,
  reconstructOriginal,
} from '../src/utils/textDiff.ts'

function assertDiffInvariants(
  original: string,
  improved: string,
  result: TextDiffResult,
): void {
  assert.equal(
    reconstructOriginal(result.segments),
    original,
    'Reconstructed original must equal exact original text',
  )
  assert.equal(
    reconstructImproved(result.segments),
    improved,
    'Reconstructed improved must equal exact improved text',
  )

  const { statistics } = result
  assert.equal(statistics.originalCharCount, original.length)
  assert.equal(statistics.improvedCharCount, improved.length)
  assert.equal(
    statistics.originalCharCount - statistics.charsRemoved + statistics.charsAdded,
    statistics.improvedCharCount,
  )
  assert.equal(
    statistics.originalWordCount - statistics.wordsRemoved + statistics.wordsAdded,
    statistics.improvedWordCount,
  )
  assert.equal(statistics.changedSegmentCount, result.changes.length)
}

describe('computeTextDiff', () => {
  it('1. handles identical text without marking changes', () => {
    const text = 'Humanly AI refines clarity while preserving your voice.'
    const res = computeTextDiff(text, text)

    assertDiffInvariants(text, text, res)
    assert.equal(res.hasChanges, false)
    assert.equal(res.changes.length, 0)
    assert.equal(res.statistics.wordsAdded, 0)
    assert.equal(res.statistics.wordsRemoved, 0)
    assert.equal(res.statistics.charsAdded, 0)
    assert.equal(res.statistics.charsRemoved, 0)
    assert.deepEqual(res.segments, [
      { value: text, type: 'unchanged', changeIndex: null },
    ])
  })

  it('2. detects one word added', () => {
    const original = 'The team shipped the release.'
    const improved = 'The engineering team shipped the release.'
    const res = computeTextDiff(original, improved)

    assertDiffInvariants(original, improved, res)
    assert.equal(res.hasChanges, true)
    assert.equal(res.statistics.wordsAdded, 1)
    assert.equal(res.statistics.wordsRemoved, 0)
    assert.equal(
      res.segments.some((s) => s.type === 'added' && s.value.includes('engineering')),
      true,
    )
  })

  it('3. detects one word removed', () => {
    const original = 'The very quick summary helped everyone.'
    const improved = 'The quick summary helped everyone.'
    const res = computeTextDiff(original, improved)

    assertDiffInvariants(original, improved, res)
    assert.equal(res.hasChanges, true)
    assert.equal(res.statistics.wordsRemoved, 1)
    assert.equal(res.statistics.wordsAdded, 0)
    assert.equal(
      res.segments.some((s) => s.type === 'removed' && s.value.includes('very')),
      true,
    )
  })

  it('4. detects one word replaced and counts removal plus addition', () => {
    const original = 'We must utilize clear phrasing.'
    const improved = 'We must use clear phrasing.'
    const res = computeTextDiff(original, improved)

    assertDiffInvariants(original, improved, res)
    assert.equal(res.hasChanges, true)
    assert.equal(res.statistics.wordsRemoved, 1)
    assert.equal(res.statistics.wordsAdded, 1)
    assert.equal(res.statistics.changedSegmentCount, 1)
    assert.equal(res.changes[0]?.removedText, 'utilize')
    assert.equal(res.changes[0]?.addedText, 'use')
  })

  it('5. handles a complete sentence rewritten', () => {
    const original = 'In order to achieve optimal outcomes, stakeholders should collaborate.'
    const improved = 'Teams get better results when they work together.'
    const res = computeTextDiff(original, improved)

    assertDiffInvariants(original, improved, res)
    assert.equal(res.hasChanges, true)
    assert.ok(res.statistics.changedSegmentCount >= 1)
  })

  it('6. handles multiple changes in one paragraph without marking the whole paragraph changed', () => {
    const original =
      'Artificial intelligence has significantly transformed education by providing students with innovative opportunities for learning.'
    const improved =
      'Artificial intelligence has reshaped education by giving students new opportunities for learning.'
    const res = computeTextDiff(original, improved)

    assertDiffInvariants(original, improved, res)
    const unchangedText = res.segments
      .filter((s) => s.type === 'unchanged')
      .map((s) => s.value)
      .join('')
    assert.ok(unchangedText.includes('Artificial intelligence has'))
    assert.ok(unchangedText.includes('opportunities for learning.'))
    assert.ok(res.changes.length >= 2)
  })

  it('7. preserves multiple paragraphs and paragraph breaks', () => {
    const original = 'First paragraph stays intact.\n\nSecond paragraph has minor edits here.'
    const improved = 'First paragraph stays intact.\n\nSecond paragraph has clear edits here.'
    const res = computeTextDiff(original, improved)

    assertDiffInvariants(original, improved, res)
    assert.equal(res.changes.length, 1)
    assert.equal(res.changes[0]?.removedText, 'minor')
    assert.equal(res.changes[0]?.addedText, 'clear')
  })

  it('8. isolates punctuation changes without discarding adjacent words', () => {
    const original = 'Hello, world!'
    const improved = 'Hello; world.'
    const res = computeTextDiff(original, improved)

    assertDiffInvariants(original, improved, res)
    const unchangedWords = res.segments
      .filter((s) => s.type === 'unchanged')
      .map((s) => s.value)
      .join('')
    assert.ok(unchangedWords.includes('Hello'))
    assert.ok(unchangedWords.includes('world'))
    assert.equal(res.statistics.wordsAdded, 0)
    assert.equal(res.statistics.wordsRemoved, 0)
  })

  it('9. handles numbers, decimals, percentages, and dates accurately', () => {
    const original = "Revenue rose 18.5% to $20,000 on 03/15/2024, didn't it?"
    const improved = "Revenue rose 22.5% to $20,000 on 03/15/2025, didn't it?"
    const res = computeTextDiff(original, improved)

    assertDiffInvariants(original, improved, res)
    assert.equal(res.changes.length, 2)
    assert.equal(res.changes[0]?.removedText, '18.5')
    assert.equal(res.changes[0]?.addedText, '22.5')
    assert.equal(res.changes[1]?.removedText, '2024')
    assert.equal(res.changes[1]?.addedText, '2025')
  })

  it('10. handles technical terms, hyphenated words, and inline code', () => {
    const original =
      'Call `compute_hash()` for cross-functional state sync using HTTP/2.'
    const improved =
      'Invoke `compute_hash()` for cross-functional state sync over HTTP/2.'
    const res = computeTextDiff(original, improved)

    assertDiffInvariants(original, improved, res)
    assert.equal(res.changes.length, 2)
    assert.equal(res.changes[0]?.removedText, 'Call')
    assert.equal(res.changes[0]?.addedText, 'Invoke')
    assert.equal(res.changes[1]?.removedText, 'using')
    assert.equal(res.changes[1]?.addedText, 'over')
  })

  it('11. handles Unicode and Bengali-English mixed text accurately', () => {
    const original = 'Humanly AI বাংলা লেখাকে আরও স্বাভাবিক ও clear করে।'
    const improved = 'Humanly AI বাংলা লেখাকে আরও প্রাঞ্জল ও natural করে।'
    const res = computeTextDiff(original, improved)

    assertDiffInvariants(original, improved, res)
    assert.equal(res.changes.length, 2)
    assert.equal(res.changes[0]?.removedText, 'স্বাভাবিক')
    assert.equal(res.changes[0]?.addedText, 'প্রাঞ্জল')
    assert.equal(res.changes[1]?.removedText, 'clear')
    assert.equal(res.changes[1]?.addedText, 'natural')
  })

  it('12. preserves multiple spaces, tabs, and CRLF/LF newlines', () => {
    const original = 'Line one  has   spaces.\r\n\tIndented line two.'
    const improved = 'Line one  has   spaces.\r\n\tIndented line three.'
    const res = computeTextDiff(original, improved)

    assertDiffInvariants(original, improved, res)
    assert.equal(res.changes.length, 1)
    assert.equal(res.changes[0]?.removedText, 'two')
    assert.equal(res.changes[0]?.addedText, 'three')
  })

  it('13. handles empty original text', () => {
    const original = ''
    const improved = 'Newly drafted paragraph.'
    const res = computeTextDiff(original, improved)

    assertDiffInvariants(original, improved, res)
    assert.equal(res.hasChanges, true)
    assert.equal(res.statistics.originalWordCount, 0)
    assert.equal(res.statistics.improvedWordCount, 3)
    assert.equal(res.statistics.wordsAdded, 3)
    assert.equal(res.statistics.wordsRemoved, 0)
  })

  it('14. handles empty improved text', () => {
    const original = 'Removed draft paragraph.'
    const improved = ''
    const res = computeTextDiff(original, improved)

    assertDiffInvariants(original, improved, res)
    assert.equal(res.hasChanges, true)
    assert.equal(res.statistics.originalWordCount, 3)
    assert.equal(res.statistics.improvedWordCount, 0)
    assert.equal(res.statistics.wordsAdded, 0)
    assert.equal(res.statistics.wordsRemoved, 3)
  })

  it('15. handles very long ~20,000-character text quickly and losslessly', () => {
    const sentence =
      'Clear communication helps distributed teams deliver reliable software on time. '
    const altSentence =
      'Direct communication helps remote teams ship reliable software on schedule. '
    const original = sentence.repeat(250).trim() // ~19,250 chars
    const improved = (sentence.repeat(240) + altSentence.repeat(10)).trim()

    assert.ok(original.length > 18000 && original.length <= 20000)
    assert.ok(improved.length > 18000 && improved.length <= 20000)

    const start = performance.now()
    const res = computeTextDiff(original, improved)
    const elapsedMs = performance.now() - start

    assertDiffInvariants(original, improved, res)
    assert.equal(res.hasChanges, true)
    assert.ok(elapsedMs < 1000, `Expected fast diff (<1000ms), got ${elapsedMs}ms`)
  })
})
