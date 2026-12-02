import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { createElement, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer, type ViteDevServer } from 'vite'

interface ComparisonPanelProps {
  originalText: string
  rewrittenText: string
  versionLabel: string
}

describe('ComparisonPanel component rendering', () => {
  let viteServer: ViteDevServer
  let ComparisonPanel: ComponentType<ComparisonPanelProps>

  before(async () => {
    viteServer = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    })
    const mod = await viteServer.ssrLoadModule(
      '/src/components/results/ComparisonPanel.tsx',
    )
    ComparisonPanel = mod.ComparisonPanel as ComponentType<ComparisonPanelProps>
  })

  after(async () => {
    await viteServer.close()
  })

  it('shows no-change message and omits statistics when texts are identical', () => {
    const html = renderToStaticMarkup(
      createElement(ComparisonPanel, {
        originalText: 'Unchanged text content.',
        rewrittenText: 'Unchanged text content.',
        versionLabel: 'Improved Version',
      }),
    )

    assert.match(html, /No textual changes detected/)
    assert.doesNotMatch(html, /Change Statistics/)
    assert.doesNotMatch(html, /<del\b/)
    assert.doesNotMatch(html, /<ins\b/)
  })

  it('highlights removed and added segments and displays statistics safely', () => {
    const html = renderToStaticMarkup(
      createElement(ComparisonPanel, {
        originalText: 'We must utilize <script>alert(1)</script> phrasing.',
        rewrittenText: 'We must use <script>alert(1)</script> phrasing.',
        versionLabel: 'Alternative 1',
      }),
    )

    assert.match(html, /Change Statistics/)
    assert.match(html, /1 of 1/)
    assert.match(html, /<del[^>]*>utilize<\/del>/)
    assert.match(html, /<ins[^>]*>use<\/ins>/)
    assert.match(html, /Alternative 1/)
    // Verify HTML inside user text is escaped rather than injected
    assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/)
    assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
  })

  it('recalculates highlights and stats when rewrittenText changes for another alternative', () => {
    const alt1Html = renderToStaticMarkup(
      createElement(ComparisonPanel, {
        originalText: 'The utilization of AI improves learning.',
        rewrittenText: 'AI improves learning.',
        versionLabel: 'Alternative 1',
      }),
    )
    const alt2Html = renderToStaticMarkup(
      createElement(ComparisonPanel, {
        originalText: 'The utilization of AI improves learning.',
        rewrittenText: 'Using artificial intelligence strengthens student learning.',
        versionLabel: 'Alternative 2',
      }),
    )

    assert.match(alt1Html, /<del[^>]*>The utilization of <\/del>/)
    assert.match(alt2Html, /Alternative 2/)
    assert.match(alt2Html, /<ins[^>]*>Using artificial intelligence strengthens student<\/ins>/)
    assert.notEqual(alt1Html, alt2Html)
  })
})
