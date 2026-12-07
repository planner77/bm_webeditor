import { readFileSync } from 'node:fs'
import { dirname, posix, resolve } from 'node:path'
import { git } from './source.mjs'
import { manualChecks, registry, regressions } from './registry.mjs'

export const ignoredEvidence = [
  '.local/verify/runs/probe/artifacts/stdout',
  '.local/verify/events.jsonl',
  'output/playwright/net-preview.json',
  'output/playwright/run-preview/trace.zip',
]

export function checkDocumentation(root, source) {
  const files = new Set(source.files.filter(([, , hash]) => hash).map(([path]) => path))
  git(root, 'diff', '--check', source.base)
  for (const path of ignoredEvidence) git(root, 'check-ignore', '--quiet', '--no-index', '--', path)
  if ([...files].some(path => /^(?:\.local|output|test-results|playwright-report)\//.test(path))) {
    throw new Error('Private evidence path appears in source')
  }
  const text = path => readFileSync(resolve(root, path), 'utf8')
  let links = 0
  for (const path of files) {
    if (!path.endsWith('.md')) continue
    const content = text(path).replace(/^```[^]*?^```[^\n]*$/gm, '')
    for (const [, target] of content.matchAll(/\]\(([^\s)]+)\)/g)) {
      if (/^(#|[a-z]+:|\/)/i.test(target)) continue
      const local = posix.normalize(posix.join(dirname(path), decodeURIComponent(target.split('#')[0])))
      if (!files.has(local) && ![...files].some(name => name.startsWith(local + '/'))) {
        throw new Error('Missing relative Markdown target from ' + path + ': ' + local)
      }
      links++
    }
  }
  const index = text('docs/REGRESSION_INDEX.md')
  const ledgerIds = new Set()
  for (const issue of [2, 3, 4, 6, 7, 8, 12, 13, 17, 20, 22, 23, 32]) {
    const path = 'docs/ISSUE_' + issue + '_FAILURE_ANALYSIS.md'
    if (issue > 4 && !files.has(path)) continue
    const content = text(path)
    for (const [id] of content.matchAll(new RegExp('\\bI' + issue + '-[PF]\\d{2}\\b', 'g'))) ledgerIds.add(id)
  }
  if (ledgerIds.size !== Object.keys(regressions).length) throw new Error('Incomplete failure ledger mapping')
  for (const [id, tests] of Object.entries(regressions)) {
    // The index also uses shorthand IDs in grouped rows.
    if (!ledgerIds.has(id) || !index.includes(id) || tests.some(test => !registry[test] && !manualChecks[test])) {
      throw new Error('Unresolved regression mapping: ' + id)
    }
  }
  const issue5 = 'docs/ISSUE_5_FAILURE_ANALYSIS.md'
  let issue5Events = 0
  if (files.has(issue5)) {
    const content = text(issue5)
    const ids = [...content.matchAll(/^### (I5-F\d{2})\b/gm)].map(match => match[1])
    if (new Set(ids).size !== ids.length || ids.some(id => !index.includes(id))) throw new Error('Unresolved #5 history')
    issue5Events = ids.length
  }
  return { links, regressions: ledgerIds.size, issue5Events, ignoredPaths: ignoredEvidence.length }
}
