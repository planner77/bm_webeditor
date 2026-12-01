import { relative, resolve } from 'node:path'
import { readFileSync } from 'node:fs'
import { casesFor } from './registry.mjs'
import { readJson } from './source.mjs'

const count = (rows, status) => rows.filter(row => row.status === status).length
const key = row => JSON.stringify(row.id)

export function coverage(expected, observed, list = false) {
  const expectedKeys = expected.map(id => JSON.stringify(id))
  const actualKeys = observed.map(key)
  const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0
  const ordered = [...observed].sort((a, b) => compare(key(a), key(b)))
  const expectedSet = new Set(expectedKeys)
  const actualSet = new Set(actualKeys)
  const missing = expected.filter(id => !actualSet.has(JSON.stringify(id)))
  const extra = observed.filter(row => !expectedSet.has(key(row))).map(row => row.id)
  const duplicate = actualKeys.length !== actualSet.size || expectedKeys.length !== expectedSet.size
  const counts = Object.fromEntries(['PASS', 'FAIL', 'SKIPPED', 'TODO', 'UNKNOWN'].map(status => [status, count(observed, status)]))
  counts.MISSING = missing.length
  const complete = expected.length > 0 && !duplicate && !missing.length && !extra.length
  const status = counts.FAIL ? 'FAIL' :
    complete && (list || counts.PASS === expected.length) ? 'PASS' : 'BLOCKED'
  return { status, reason: status === 'PASS' ? null : duplicate ? 'DUPLICATE_CASE' :
    !complete ? 'CASE_SET_MISMATCH' : 'CASE_STATUS', expected, observed: ordered, missing, extra, duplicate, counts }
}

function unitPath(root, path) {
  const name = relative(root, resolve(root, path)).replaceAll('\\', '/')
  if (!name.startsWith('tests/unit/')) throw new Error('Unit path outside registry')
  return name
}

export function unitReport(report, root, list) {
  if (list) {
    if (!Array.isArray(report)) throw new Error('Invalid Vitest discovery')
    return report.map(test => {
      if (typeof test.name !== 'string' || !test.name) throw new Error('Invalid Vitest case name')
      return { id: [unitPath(root, test.file), test.name.replaceAll(' > ', ' ')], status: 'DISCOVERED' }
    })
  }
  const rows = report.testResults.flatMap(file => file.assertionResults.map(test => ({
    id: [unitPath(root, file.name), test.fullName],
    status: ({ passed: 'PASS', failed: 'FAIL', pending: 'SKIPPED', skipped: 'SKIPPED', todo: 'TODO' })[test.status] ?? 'UNKNOWN',
    ...(test.failureMessages?.length ? { errors: test.failureMessages } : {}),
  })))
  const reported = [report.numTotalTests, report.numPassedTests, report.numFailedTests, report.numPendingTests, report.numTodoTests]
  const actual = [rows.length, ...['PASS', 'FAIL', 'SKIPPED', 'TODO'].map(status => count(rows, status))]
  if (actual.some((n, i) => n !== reported[i])) throw new Error('Inconsistent Vitest test counters')
  if (typeof report.success !== 'boolean' || (report.success && (report.numFailedTestSuites !== 0 || actual[2] !== 0))) {
    throw new Error('Inconsistent Vitest suite counters')
  }
  return rows
}

export function browserReport(report, list) {
  if (report.errors.length) throw new Error('Playwright global error')
  const rows = []
  function visit(suite, titles) {
    for (const spec of suite.specs ?? []) {
      if (!/^[^/].*\.spec\.[cm]?[jt]sx?$/.test(spec.file) || spec.file.split('/').includes('..') || !spec.tests.length) {
        throw new Error('Unexpected Playwright case file')
      }
      for (const test of spec.tests) {
        const actual = test.results[0]?.status
        const status = list ? 'DISCOVERED' :
          test.results.length !== 1 || test.expectedStatus !== 'passed' ?
            (test.status === 'skipped' ? 'SKIPPED' : 'UNKNOWN') :
            test.status === 'expected' && actual === 'passed' && spec.ok ? 'PASS' :
            actual === 'skipped' ? 'SKIPPED' : ['failed', 'timedOut', 'interrupted'].includes(actual) ? 'FAIL' : 'UNKNOWN'
        rows.push({ id: ['tests/e2e/' + spec.file, [...titles, spec.title].join(' > '), test.projectName], status,
          ...(test.results[0]?.errors?.length ? { errors: test.results[0].errors.map(error => error.stack ?? error.message ?? '') } : {}) })
      }
    }
    for (const child of suite.suites ?? []) visit(child, [...titles, child.title])
  }
  for (const suite of report.suites) visit(suite, [])
  if (!list && (report.stats.expected !== count(rows, 'PASS') || report.stats.skipped !== count(rows, 'SKIPPED') ||
    report.stats.unexpected !== count(rows, 'FAIL') || report.stats.flaky !== 0)) {
    throw new Error('Inconsistent Playwright test counters')
  }
  return rows
}

const pass = details => ({ status: 'PASS', ...details })

export function judgeAudit(report) {
  const severities = ['info', 'low', 'moderate', 'high', 'critical']
  const totals = report?.metadata?.vulnerabilities
  if (report?.error || report?.auditReportVersion !== 2 || !report.vulnerabilities || !totals ||
      !severities.every(key => Number.isSafeInteger(totals[key]) && totals[key] >= 0) ||
      totals.total !== severities.reduce((sum, key) => sum + totals[key], 0) ||
      totals.total !== Object.keys(report.vulnerabilities).length) {
    return { status: 'BLOCKED', reason: 'AUDIT_RESPONSE_UNAVAILABLE' }
  }
  return totals.total ? { status: 'FAIL', reason: 'ADVISORY', details: totals } : pass({ details: totals })
}

export function evaluate(task, process, paths, root, discovered) {
  if (process.reason) return { status: 'BLOCKED', reason: process.reason }
  const json = () => readJson(paths.stdout)
  const expectsCases = ['unit-list', 'unit', 'browser-list', 'browser'].includes(task.kind)
  if (process.exit !== 0 && task.kind !== 'audit' && !expectsCases) {
    return { status: task.id.includes('install') ? 'BLOCKED' : 'FAIL', reason: 'COMMAND_EXIT' }
  }
  try {
    let result
    if (expectsCases) {
      const expected = casesFor(task)
      const list = task.kind.endsWith('-list')
      const report = task.kind === 'unit' ? readJson(paths.report) : json()
      const rows = task.kind.startsWith('unit') ? unitReport(report, root, list) : browserReport(report, list)
      result = coverage(expected, rows, list)
      if (!list) {
        const discovery = coverage(expected, discovered ?? [], true)
        if (discovery.status !== 'PASS') return { ...result, status: 'BLOCKED', reason: 'DISCOVERY_MISMATCH' }
        result.discovered = discovery.observed.map(row => row.id)
      }
    } else if (task.kind === 'audit') {
      result = judgeAudit(json())
    } else if (task.kind === 'sbom') {
      const report = json()
      if (report.bomFormat !== 'CycloneDX' || !report.components?.length || !report.dependencies?.length) {
        throw new Error('Missing CycloneDX components or graph')
      }
      const ids = report.components.map(item => item['bom-ref'])
      if (ids.some(id => typeof id !== 'string' || !id) || new Set(ids).size !== ids.length) throw new Error('Invalid SBOM identities')
      result = pass({ details: { components: ids.length, dependencyNodes: report.dependencies.length } })
    } else if (task.kind === 'graph') {
      const graph = json()
      if (graph.problems?.length || !Object.keys(graph.dependencies ?? {}).length) throw new Error('Missing or invalid npm dependency graph')
      result = pass({ details: { direct: Object.keys(graph.dependencies).length } })
    } else if (task.kind === 'inventory') {
      const inventory = readJson(resolve(paths.dir, 'inventory/inventory.json'))
      const lock = readJson(resolve(root, 'package-lock.json'))
      const expected = new Set(Object.entries(lock.packages).filter(([, item]) => item.integrity)
        .map(([path, item]) => (item.name ?? path.split('node_modules/').at(-1)) + '@' + item.version))
      if (inventory.length !== expected.size || !inventory.every(item => expected.delete(item.id) && item.files) ||
          readFileSync(resolve(paths.dir, 'inventory/THIRD_PARTY_NOTICES.txt'), 'utf8') !== readFileSync(resolve(root, 'THIRD_PARTY_NOTICES.txt'), 'utf8')) {
        throw new Error('Incomplete license or NOTICE coverage')
      }
      result = pass({ details: { packages: inventory.length } })
    } else {
      result = pass()
    }
    return process.exit !== 0 && result.status === 'PASS' ? { ...result, status: 'FAIL', reason: 'COMMAND_EXIT' } : result
  } catch {
    return { status: 'BLOCKED', reason: task.kind === 'audit' ? 'AUDIT_RESPONSE_UNAVAILABLE' : 'MISSING_OR_INVALID_REPORT' }
  }
}
