import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { createElement, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer, type ViteDevServer } from 'vite'
import type {
  MeaningMatchResponse,
  WorkflowPipelineState,
} from '../src/types/humanizer.ts'

interface WorkflowPipelinePanelProps {
  pipeline: WorkflowPipelineState | null
  error: null
  onDismissError: () => void
  onRunAgain: () => void
  onReset: () => void
  canRunAgain: boolean
  onOpenInMeaningMatcher: (payload: {
    textA: string
    textB: string
    preloadedResult?: MeaningMatchResponse | null
  }) => void
}

describe('WorkflowPipelinePanel component rendering', () => {
  let viteServer: ViteDevServer
  let WorkflowPipelinePanel: ComponentType<WorkflowPipelinePanelProps>

  before(async () => {
    viteServer = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    })
    const mod = await viteServer.ssrLoadModule(
      '/src/components/results/WorkflowPipelinePanel.tsx',
    )
    WorkflowPipelinePanel =
      mod.WorkflowPipelinePanel as ComponentType<WorkflowPipelinePanelProps>
  })

  after(async () => {
    await viteServer.close()
  })

  it('renders empty 4-step preview before running', () => {
    const html = renderToStaticMarkup(
      createElement(WorkflowPipelinePanel, {
        pipeline: null,
        error: null,
        onDismissError: () => {},
        onRunAgain: () => {},
        onReset: () => {},
        canRunAgain: true,
        onOpenInMeaningMatcher: () => {},
      }),
    )

    assert.match(html, /Automated 4-Step Pipeline Ready/)
    assert.match(html, /1\. Compress Paragraph/)
    assert.match(html, /4\. Compare vs\. Compressed/)
  })

  it('renders progressive step status and final 4-step outputs with copy buttons', () => {
    const html = renderToStaticMarkup(
      createElement(WorkflowPipelinePanel, {
        pipeline: {
          originalText:
            'In order to ensure cross-functional alignment, project leads share weekly updates.',
          style: 'professional',
          shortenLevel: 'moderate',
          intensity: 'moderate',
          steps: [
            {
              key: 'compress',
              stepNumber: 1,
              title: 'Compress Paragraph',
              description: 'Shortening draft.',
              status: 'completed',
            },
            {
              key: 'compare_initial',
              stepNumber: 2,
              title: 'Compare vs. Original',
              description: 'Checking original vs compressed.',
              status: 'completed',
            },
            {
              key: 'humanize',
              stepNumber: 3,
              title: 'Re-humanize Compressed Text',
              description: 'Refining flow.',
              status: 'completed',
            },
            {
              key: 'compare_final',
              stepNumber: 4,
              title: 'Compare vs. Compressed',
              description: 'Checking compressed vs final.',
              status: 'completed',
            },
          ],
          compressedResult: {
            success: true,
            original_text:
              'In order to ensure cross-functional alignment, project leads share weekly updates.',
            rewritten_text: 'Project leads share weekly updates for alignment.',
            style: 'professional',
            shorten_level: 'moderate',
            word_count: { original: 11, rewritten: 7 },
            length_change_percent: -39.5,
          },
          initialComparison: {
            success: true,
            text_a:
              'In order to ensure cross-functional alignment, project leads share weekly updates.',
            text_b: 'Project leads share weekly updates for alignment.',
            verdict: 'same_meaning_shorter',
            verdict_label: 'Same meaning — shorter & reworded',
            is_same_meaning: true,
            is_shorter: true,
            meaning_similarity_score: 95,
            word_count_a: 11,
            word_count_b: 7,
            word_delta: -4,
            char_count_a: 81,
            char_count_b: 49,
            length_change_percent: -39.5,
            verdict_summary: 'Compressed version preserves the core point.',
            shared_core_points: ['Leads share weekly updates for alignment.'],
            key_differences: [],
            preservation_report: {
              meaning_preservation: { status: 'passed', warnings: [] },
              preserved_elements: [],
              flagged_elements: [],
            },
          },
          humanizedResult: {
            success: true,
            original_text: 'Project leads share weekly updates for alignment.',
            rewritten_text:
              'Project leads provide weekly updates to keep teams aligned.',
            style: 'professional',
            word_count: { original: 7, rewritten: 9 },
            changes_summary: ['Smoothed phrasing while keeping brevity.'],
          },
          finalComparison: {
            success: true,
            text_a: 'Project leads share weekly updates for alignment.',
            text_b:
              'Project leads provide weekly updates to keep teams aligned.',
            verdict: 'same_meaning_longer',
            verdict_label: 'Same meaning — expanded',
            is_same_meaning: true,
            is_shorter: false,
            meaning_similarity_score: 96,
            word_count_a: 7,
            word_count_b: 9,
            word_delta: 2,
            char_count_a: 49,
            char_count_b: 59,
            length_change_percent: 20.4,
            verdict_summary:
              'Re-humanized version retains the compressed meaning.',
            shared_core_points: ['Weekly team alignment updates.'],
            key_differences: [],
            preservation_report: {
              meaning_preservation: { status: 'passed', warnings: [] },
              preserved_elements: [],
              flagged_elements: [],
            },
          },
          isRunning: false,
          isComplete: true,
        },
        error: null,
        onDismissError: () => {},
        onRunAgain: () => {},
        onReset: () => {},
        canRunAgain: true,
        onOpenInMeaningMatcher: () => {},
      }),
    )

    assert.match(html, /Step 1 Result · Compressed Draft/)
    assert.match(html, /Copy compressed text/)
    assert.match(html, /Step 2 Result · Original vs\. Compressed Meaning Check/)
    assert.match(html, /Step 3 Result · Re-humanized Output/)
    assert.match(html, /Copy humanized text/)
    assert.match(html, /Step 4 Result · Compressed vs\. Final Humanized Check/)
    assert.match(html, /Final Humanized \(Step 3\)/)
  })
})
