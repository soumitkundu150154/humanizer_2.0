import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { createElement, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer, type ViteDevServer } from 'vite'
import type { MeaningMatchResponse } from '../src/types/humanizer.ts'

interface MeaningMatchCardProps {
  match: MeaningMatchResponse
  title?: string
  labelA?: string
  labelB?: string
}

describe('MeaningMatchCard component rendering', () => {
  let viteServer: ViteDevServer
  let MeaningMatchCard: ComponentType<MeaningMatchCardProps>

  before(async () => {
    viteServer = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    })
    const mod = await viteServer.ssrLoadModule(
      '/src/components/results/MeaningMatchCard.tsx',
    )
    MeaningMatchCard = mod.MeaningMatchCard as ComponentType<MeaningMatchCardProps>
  })

  after(async () => {
    await viteServer.close()
  })

  it('renders same-meaning shorter verdict, length delta, shared points, and preservation pass', () => {
    const html = renderToStaticMarkup(
      createElement(MeaningMatchCard, {
        match: {
          success: true,
          text_a: 'AI systems help teams write faster every day across workflows.',
          text_b: 'AI helps teams write faster.',
          verdict: 'same_meaning_shorter',
          verdict_label: 'Same Meaning, Shorter',
          is_same_meaning: true,
          is_shorter: true,
          meaning_similarity_score: 94,
          word_count_a: 11,
          word_count_b: 5,
          word_delta: -6,
          char_count_a: 62,
          char_count_b: 28,
          length_change_percent: -54.5,
          verdict_summary: 'Paragraph B conveys the same core claim in fewer words.',
          shared_core_points: ['AI increases team writing speed.'],
          key_differences: [],
          preservation_report: {
            meaning_preservation: {
              status: 'passed',
              warnings: [],
            },
            preserved_elements: ['Core subject'],
            flagged_elements: [],
          },
          disclaimer: 'Editorial semantic assessment.',
        },
        labelA: 'Original',
        labelB: 'Shortened',
      }),
    )

    assert.match(html, /Same Meaning, Shorter/)
    assert.match(html, /54\.5% shorter/)
    assert.match(html, /94 \/ 100/)
    assert.match(html, /AI increases team writing speed\./)
    assert.match(html, /No substantive differences in meaning detected\./)
    assert.match(html, /Preservation Check: Passed/)
  })

  it('renders different-meaning verdict with key differences and preservation warnings', () => {
    const html = renderToStaticMarkup(
      createElement(MeaningMatchCard, {
        match: {
          success: true,
          text_a: 'Revenue grew 25% in 2025.',
          text_b: 'Costs dropped 10% in 2024.',
          verdict: 'different_meaning',
          verdict_label: 'Different Meaning',
          is_same_meaning: false,
          is_shorter: false,
          meaning_similarity_score: 18,
          word_count_a: 5,
          word_count_b: 5,
          word_delta: 0,
          char_count_a: 27,
          char_count_b: 27,
          length_change_percent: 0,
          verdict_summary: 'The two paragraphs discuss different metrics and years.',
          shared_core_points: [],
          key_differences: ['Revenue vs. costs metric mismatch', '2025 vs. 2024'],
          preservation_report: {
            meaning_preservation: {
              status: 'review',
              warnings: ['Numeric values differ between paragraphs.'],
            },
            preserved_elements: [],
            flagged_elements: ['25%', '2025'],
          },
        },
      }),
    )

    assert.match(html, /Different Meaning/)
    assert.match(html, /18 \/ 100/)
    assert.match(html, /No overlapping core claims identified\./)
    assert.match(html, /Revenue vs\. costs metric mismatch/)
    assert.match(html, /Preservation Check: Needs Review/)
    assert.match(html, /Numeric values differ between paragraphs\./)
  })
})
