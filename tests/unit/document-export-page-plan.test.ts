import { describe, expect, it } from 'vitest'
import { planOutputPages, renderOutputHtml } from '../../apps/doc-tiptap/src/output/page-plan'

describe('I22-V02 output-only page plan', () => {
  it('covers each original block exactly once, sorts breaks without mutating input', () => {
    const breaks = Object.freeze([3, 1])
    expect(planOutputPages(5, breaks)).toEqual([{ start: 0, end: 1 }, { start: 1, end: 3 }, { start: 3, end: 5 }])
    expect(breaks).toEqual([3, 1])
    expect(planOutputPages(1, [])).toEqual([{ start: 0, end: 1 }])
  })
  it('rejects invalid counts, endpoints, duplicates and excessive pages', () => {
    for (const [n, breaks] of [[0, []], [1001, []], [2, [0]], [2, [2]], [3, [1, 1]], [2, [.5]], [2, [NaN]], [101, Array.from({length: 100}, (_, i) => i + 1)]] as const) {
      expect(() => planOutputPages(n, breaks)).toThrow()
    }
  })
  it('preserves an entire merged table within one manual section and isolates the selected page', () => {
    const blocks = Object.freeze(['<h1>Heading A / 제목 A</h1>', '<table><tbody><tr><th colspan="2">Merged AB</th></tr><tr><td>Cell 2</td><td>Cell 4</td></tr></tbody></table>', '<h2>Heading B / 제목 B</h2>', '<p>Second page only</p>'])
    const html = renderOutputHtml(blocks, [2], '/assets/print.css')
    expect(html.match(/<section class="output-page">/g)).toHaveLength(2)
    expect(html).toContain('colspan="2"')
    expect(renderOutputHtml(blocks, [2], '/assets/print.css', 1)).toContain('Second page only')
    expect(renderOutputHtml(blocks, [2], '/assets/print.css', 1)).not.toContain('Merged AB')
    expect(html).toContain("default-src 'none'")
    expect(html).toContain('<link rel="stylesheet" href="/assets/print.css">')
    expect(() => renderOutputHtml(blocks, [2], '//example.invalid/theme.css')).toThrow('INVALID_STYLESHEET')
    expect(blocks[0]).toBe('<h1>Heading A / 제목 A</h1>')
  })
  it('rejects out of range page and UTF-8 bytes above cap', () => {
    expect(() => renderOutputHtml(['<p>one</p>'], [], '/assets/print.css', 1)).toThrow('INVALID_PAGE')
    expect(() => renderOutputHtml(['한'.repeat(800000)], [], '/assets/print.css')).toThrow('LIMIT')
  })
})
