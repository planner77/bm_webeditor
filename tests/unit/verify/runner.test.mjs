import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { closeSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { setTimeout as delay } from 'node:timers/promises'
import { join } from 'node:path'
import { afterEach, expect, test } from 'vitest'
import { acquireLease, argumentsFor, validateGates } from '../../../scripts/verify/cli.mjs'
import { checkDocumentation } from '../../../scripts/verify/docs.mjs'
import { appendEvents, excerpt, failureGroups, openRun, receiptIdentity, receiptTaskKey, reuseReason, seal, summary } from '../../../scripts/verify/evidence.mjs'
import { installState } from '../../../scripts/verify/environment.mjs'
import { loopbackOnly } from '../../../scripts/verify/offline.mjs'
import { exitFor, prerequisites, runProcess } from '../../../scripts/verify/process.mjs'
import { browserReport, coverage, evaluate, judgeAudit, unitReport } from '../../../scripts/verify/reporters.mjs'
import { admission, casesFor, exactIssuePlan, feedbackLive, issueVerification, manual, planChanges, registry, tasks } from '../../../scripts/verify/registry.mjs'
import { changedPaths, checkSnapshot, git, snapshot, sourceState, validateAdmission, watchSource } from '../../../scripts/verify/source.mjs'

const dirs = []
function temp() {
  const result = mkdtempSync(join(tmpdir(), 'bm-verify-test-'))
  dirs.push(result)
  return result
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { force: true, recursive: true })
})

function fixtureRepo() {
  const dir = temp()
  const run = (...args) => execFileSync('git', ['-C', dir, ...args]).toString().trim()
  run('init', '-q')
  run('config', 'user.email', 'verify@example.invalid')
  run('config', 'user.name', 'Synthetic fixture')
  writeFileSync(join(dir, 'README.md'), 'fixture\n')
  writeFileSync(join(dir, '.gitignore'), '.private\n')
  run('add', '.')
  run('commit', '-qm', 'Fixture')
  return { dir, run, head: run('rev-parse', 'HEAD') }
}

const opts = ['--mode', 'QUICK', '--issue', '5', '--base', 'a'.repeat(40)]
const expected = [['tests/unit/verify/example.test.ts', 'case']]
const answer = { id: expected[0], status: 'PASS' }
const fixtureId = '20261201010809-aaaaaaaaaaaa'
const proofTask = { id: 'static.lint' }
const exact = { identity: 'exact', scope: 'EXACT', key: 'task-key' }
const pass = { exit: 0, status: 'PASS', disposition: 'EXECUTED', key: exact.key }
const proof = { identity: exact.identity, gate: 'ELIGIBLE', plan: { scope: 'EXACT' }, results: { 'static.lint': pass } }

test('I5-V01 fixed CLI rejects arbitrary commands, invalid refs, conflicting modes and unsafe evidence paths', () => {
  expect(argumentsFor(opts)).toMatchObject({ mode: 'QUICK', issue: 5 })
  expect(argumentsFor(['--summary', fixtureId, '--failure', 'a'.repeat(20), '--offset', '12'])).toHaveProperty('offset', '12')
  for (const args of [
    [...opts, '--command', 'node'], ['--summary', '../../result'], [...opts, '--list', '--plan'],
    [...opts, '--resume', fixtureId, '--no-reuse'], [...opts, '--profile', 'external'],
    [...opts, '--summary', fixtureId], [...opts.slice(0, -1), 'HEAD'],
  ]) expect(() => argumentsFor(args)).toThrow()
})

test('I5-V01 expected, discovered and executed sets reject zero, duplicates, skip, todo and missing cases', () => {
  expect(coverage(expected, [answer]).status).toBe('PASS')
  expect(coverage(expected, [{ ...answer, status: 'DISCOVERED' }], true).status).toBe('PASS')
  const another = { id: [expected[0][0], 'later case'], status: 'PASS' }
  const both = [...expected, another.id]
  expect(coverage(both, [another, answer]).observed).toEqual(coverage(both, [answer, another]).observed)
  expect(coverage(expected, []).missing).toEqual(expected)
  expect(coverage([], []).status).toBe('BLOCKED')
  expect(coverage(expected, [answer, answer]).duplicate).toBe(true)
  for (const status of ['SKIPPED', 'TODO', 'UNKNOWN', 'DISCOVERED']) {
    expect(coverage(expected, [{ ...answer, status }]).status).toBe('BLOCKED')
  }
  expect(coverage(expected, [{ ...answer, status: 'FAIL' }]).status).toBe('FAIL')
})

test('I5-V01 actual Vitest CLI refuses focus-only: test.only cannot satisfy the expected set', () => {
  const dir = temp()
  symlinkSync(join(process.cwd(), 'node_modules'), join(dir, 'node_modules'))
  const fixture = join(dir, 'focus.test.ts')
  const project = join(dir, 'vitest.config.mjs')
  writeFileSync(fixture, "import { test } from 'vitest'\ntest.only('focus', () => {})\ntest('required', () => {})\n")
  writeFileSync(project, 'export default {test:{include:["focus.test.ts"]}}\n')
  const result = (() => {
    try {
      execFileSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', '--root', dir,
        '--config', project, '--allowOnly=false', '--no-fsModuleCache'], { stdio: 'pipe', timeout: 10_000 })
      return 0
    } catch (error) {
      expect(String(error.stderr)).toMatch(/Unexpected .only modifier|Unexpected.*only/i)
      return error.status
    }
  })()
  expect(result).toBe(1)
}, 15_000)

test('I5-V02 editor dependencies include the hub, actual browser and applicable admission obligations', () => {
  const report = planChanges([{ status: 'M', paths: ['apps/doc-tiptap/src/editor.tsx'] }], 'QUICK', 5)
  expect(report).toMatchObject({ scope: 'SCOPED', risk: 'MEDIUM', effectiveMode: 'QUICK' })
  expect(report.required).toEqual(expect.arrayContaining([
    'admission.gates', 'offline.install', 'unit.discovery', 'unit.all', 'build.hub', 'build.doc-a',
    'admission.bundle', 'e2e.list.preview', 'e2e.preview', 'e2e.dev', 'egress.preview', 'egress.dev',
  ]))
  expect(report.required).not.toContain('security.audit.prod')
  expect(planChanges([{ status: 'M', paths: ['README.md'] }], 'QUICK', 5).required).toEqual(['docs.integrity'])
  expect(planChanges([{ status: 'M', paths: ['README.md'] }], 'VERIFY', 5).required).toHaveLength(tasks.length)
})

test('I5-V02 common, unknown, rename, deletion, untracked and registry changes expand without lowering the mode', () => {
  for (const change of [
    { status: 'M', paths: ['packages/ui/src/admission.ts'] },
    { status: 'M', paths: ['package-lock.json'] },
    { status: 'M', paths: ['scripts/verify/cli.mjs'] },
    { status: 'M', paths: ['new-workspace/src/x.ts'] },
    { status: 'R100', paths: ['README.md', 'docs/replacement.md'] },
    { status: 'D', paths: ['README.md'] },
    { status: '?', paths: ['new.md'] },
  ]) {
    expect(planChanges([change], 'QUICK', 5)).toMatchObject({ effectiveMode: 'FULL', scope: 'SCOPED', required: tasks.map(task => task.id) })
  }
  expect(planChanges([{ status: 'A', paths: ['unknown.mjs'] }], 'FULL', 5).unresolved).toEqual(['unknown.mjs'])
  const raw = Buffer.from(['R100', 'old name\n한', 'new name', 'D', 'removed', ''].join('\0'))
  expect(changedPaths(raw)).toEqual([{ status: 'R100', paths: ['old name\n한', 'new name'] }, { status: 'D', paths: ['removed'] }])
})

test('I5-V03 four candidates, four pairs and two modes retain blocked engine and product states', () => {
  const plan = planChanges([], 'FULL', 5)
  expect(plan.candidates).toEqual(['DOC-A', 'DOC-B', 'SHEET-A', 'SHEET-B'])
  expect(plan.pairs).toHaveLength(4)
  expect(plan.productModes).toEqual(['NATIVE', 'EXTENDED'])
  expect(plan.admission).toEqual(admission)
  expect(admission['SHEET-B']).toMatchObject({ issue: 26, eligibility: 'BLOCKED', gate: 'FAIL', runtime: 'BLOCKED', product: 'NOT_TESTED' })
  for (const id of ['SHEET-A', 'DOC-B']) expect(admission[id]).toMatchObject({ gate: 'BLOCKED', runtime: 'BLOCKED', product: 'NOT_TESTED' })
  expect(plan.manual).toEqual(manual)
  expect(JSON.stringify(tasks)).not.toMatch(/fortune|@univer|ckeditor/i)
  expect(validateGates([{ number: 26, state: 'closed', body: '' }])).toBe(false)
  expect(validateGates([{ number: 26, state: 'open', body: 'forged' }, { number: 27, state: 'open', body: '' },
    { number: 28, state: 'open', body: '' }])).toBe(false)
})

test('I5-V03 pinned Foundation admission refuses changed lock, fixture criteria and forged candidate source before install', () => {
  const root = process.cwd()
  const pinPaths = ['package-lock.json', 'packages/fixtures/data/v1/criteria.json', 'packages/ui/src/admission.ts', '.npmrc']
  // The Runner itself tests an isolated source copy, which has no Git metadata.
  const tracked = [...pinPaths, 'package.json', 'apps/doc-tiptap/package.json', 'apps/benchmark/package.json',
    'packages/contracts/package.json', 'packages/ui/package.json', 'packages/fixtures/package.json', 'packages/exchange/package.json']
  const dir = temp()
  for (const path of tracked) {
    mkdirSync(join(dir, path, '..'), { recursive: true })
    writeFileSync(join(dir, path), readFileSync(join(root, path)))
  }
  const hashes = Object.fromEntries(pinPaths.map(path => [path, createHash('sha256').update(readFileSync(join(root, path))).digest('hex')]))
  const source = { hashes, files: [] }
  expect(() => validateAdmission(dir, source)).not.toThrow()
  for (const path of pinPaths) {
    expect(() => validateAdmission(dir, { ...source, hashes: { ...hashes, [path]: 'tampered' } })).toThrow('Foundation approval drift')
  }
  const injected = 'apps/doc-tiptap/src/blocked.ts'
  mkdirSync(join(dir, injected, '..'), { recursive: true })
  writeFileSync(join(dir, injected), "import '@fortune-sheet/core'\n")
  expect(() => validateAdmission(dir, { ...source, files: [[injected, 0, 'present']] })).toThrow('outside Foundation admission')
})

test('I5-V04 actual Git records indexed, unstaged, untracked, rename, deletion and raw byte changes', () => {
  const { dir, run, head } = fixtureRepo()
  const first = sourceState(dir, head)
  expect(sourceState(dir, head).hash).toBe(first.hash)
  writeFileSync(join(dir, 'README.md'), 'fixture\r\n')
  const dirty = sourceState(dir, head)
  expect(dirty.hash).not.toBe(first.hash)
  run('add', 'README.md')
  expect(sourceState(dir, head).hash).not.toBe(dirty.hash)
  run('commit', '-qm', 'CRLF')
  run('mv', 'README.md', 'renamed.md')
  writeFileSync(join(dir, 'new.md'), 'new')
  writeFileSync(join(dir, '.private'), 'ignored')
  const state = sourceState(dir, head)
  expect(state.changes).toEqual(expect.arrayContaining([
    { status: 'R100', paths: ['README.md', 'renamed.md'] }, { status: '?', paths: ['new.md'] },
  ]))
  expect(state.hashes['README.md']).toBeNull()
  expect(state.hashes).not.toHaveProperty('.private')
  unlinkSync(join(dir, 'renamed.md'))
  expect(sourceState(dir, head).changes).toContainEqual({ status: 'D', paths: ['renamed.md'] })
  expect(() => sourceState(dir, 'f'.repeat(40))).toThrow()
})

test('I5-V04 snapshot refuses symlinks and detects changed source in either the workspace or the snapshot', () => {
  const { dir, head } = fixtureRepo()
  const target = temp()
  const before = sourceState(dir, head)
  snapshot(dir, target, before.files)
  expect(checkSnapshot(target, before.files)).toBe(true)
  writeFileSync(join(target, 'unexpected.mjs'), 'unexpected')
  expect(checkSnapshot(target, before.files)).toBe(false)
  unlinkSync(join(target, 'unexpected.mjs'))
  writeFileSync(join(target, 'README.md'), 'changed')
  expect(checkSnapshot(target, before.files)).toBe(false)
  writeFileSync(join(dir, 'README.md'), 'changed too')
  expect(() => snapshot(dir, target, before.files)).toThrow('changed while copying')
  symlinkSync('/dev/null', join(dir, 'symlink'))
  expect(() => sourceState(dir, head)).toThrow('symlink')
})

test('I5-V05 reusable proof binds scope, environment, source, installed graph, command and prior actual PASS', () => {
  expect(reuseReason(proof, exact, proofTask)).toBeNull()
  expect(reuseReason(proof, exact, { ...proofTask, fresh: true })).toBe('FRESH_REQUIRED')
  expect(reuseReason(null, exact, proofTask)).toBe('NO_COMPLETE_ORIGIN')
  expect(reuseReason({ ...proof, gate: 'BLOCKED' }, exact, proofTask)).toBe('NO_COMPLETE_ORIGIN')
  for (const change of [{ scope: 'SCOPED' }, { identity: 'new-source-or-env' }]) {
    expect(reuseReason(proof, { ...exact, ...change }, proofTask)).toBe('SOURCE_ENV_OR_SCOPE_MISMATCH')
  }
  for (const change of [{ status: 'FAIL' }, { exit: 1 }, { reason: 'TIMED_OUT' }, { disposition: 'REUSED' }, { key: 'new-command-or-install' }]) {
    expect(reuseReason({ ...proof, results: { 'static.lint': { ...pass, ...change } } }, exact, proofTask)).toBe('NO_MATCHING_PASS')
  }
  expect(registry['security.audit.all'].fresh).toBe(true)
  expect(registry['security.audit.prod'].fresh).toBe(true)
})

test('I5-V05 and I5-V08 reject partial, modified, extra and missing evidence files', () => {
  const store = temp()
  const dir = join(store, fixtureId)
  const artifacts = join(dir, 'artifacts')
  mkdirSync(dir, { mode: 0o700 })
  mkdirSync(artifacts, { mode: 0o700 })
  const log = join(artifacts, 'stdout')
  writeFileSync(log, 'original bytes\n', { mode: 0o600 })
  expect(() => openRun(store, fixtureId)).toThrow()
  seal(dir, { id: fixtureId, gate: 'BLOCKED', plan: { required: [] }, results: {} })
  expect(openRun(store, fixtureId).result.artifacts[0].slice(0, 2)).toEqual(['stdout', 15])
  writeFileSync(log, 'tampered bytes\n')
  expect(() => openRun(store, fixtureId)).toThrow('artifact mismatch')
  writeFileSync(log, 'original bytes\n', { mode: 0o600 })
  writeFileSync(join(artifacts, 'extra'), 'new', { mode: 0o600 })
  expect(() => openRun(store, fixtureId)).toThrow('artifact mismatch')
  unlinkSync(join(artifacts, 'extra'))
  unlinkSync(log)
  expect(() => openRun(store, fixtureId)).toThrow('artifact mismatch')
})

test('I5-V06 process records both streams and actual exit without invoking a shell', async () => {
  const dir = temp()
  const stdout = join(dir, 'out')
  const stderr = join(dir, 'err')
  const result = await runProcess([process.execPath, '-e',
    'process.stdout.write(process.argv[1]);process.stderr.write("error");process.exitCode=7', '; printf unsafe'], { cwd: dir, stdout, stderr })
  expect(result).toMatchObject({ exit: 7, reason: null })
  expect(readFileSync(stdout, 'utf8')).toBe('; printf unsafe')
  expect(readFileSync(stderr, 'utf8')).toBe('error')
})

test('I5-V06 timeout, cancel, prerequisite failures and isolation proof are distinguished', async () => {
  const dir = temp()
  const argv = [process.execPath, '-e', 'setInterval(() => {}, 1000)']
  const paths = (suffix) => ({ cwd: dir, stdout: join(dir, 'out' + suffix), stderr: join(dir, 'err' + suffix), grace: 25 })
  const timeout = await runProcess(argv, { ...paths('1'), timeout: 30 })
  expect(timeout.reason).toBe('TIMED_OUT')
  const owner = new AbortController()
  const pending = runProcess(argv, { ...paths('2'), signal: owner.signal })
  owner.abort()
  expect((await pending).reason).toBe('CANCELLED')
  expect(prerequisites({ needs: ['a', 'b', 'c'] }, { a: { status: 'PASS' }, b: { status: 'FAIL' } })).toEqual(['b', 'c'])
  expect(exitFor([{ status: 'BLOCKED', reason: 'TIMED_OUT' }], 'BLOCKED')).toBe(124)
  expect(exitFor([{ status: 'BLOCKED', reason: 'CANCELLED' }], 'BLOCKED')).toBe(130)
  expect(exitFor([{ status: 'NOT_TESTED' }], 'BLOCKED')).toBe(2)
  expect(exitFor([{ status: 'UNKNOWN' }], 'BLOCKED')).toBe(2)
  const lo = [{ ifname: 'lo', flags: ['UP', 'LOOPBACK'], addr_info: [{ local: '127.0.0.1' }, { local: '::1' }] }]
  const net = 'net:[2]'
  const parent = 'net:[1]'
  expect(loopbackOnly(lo, [], [], net, parent)).toBe(true)
  expect(loopbackOnly(lo, [], [], parent, parent)).toBe(false)
  expect(loopbackOnly(lo, [], [{}], net, parent)).toBe(false)
  expect(loopbackOnly([...lo, { ifname: 'eth0' }], [], [], net, parent)).toBe(false)
})

test('I5-V07 reporter mismatches, failed audits and non-product evidence never become product PASS', () => {
  const dir = temp()
  const paths = { dir, stdout: join(dir, 'out'), report: join(dir, 'report') }
  const task = registry['security.audit.all']
  const metadata = { vulnerabilities: { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 } }
  const report = { auditReportVersion: 2, vulnerabilities: {}, metadata }
  expect(judgeAudit(report).status).toBe('PASS')
  expect(judgeAudit({ ...report, vulnerabilities: { synthetic: {} },
    metadata: { vulnerabilities: { ...metadata.vulnerabilities, low: 1, total: 1 } } }).status).toBe('FAIL')
  expect(judgeAudit({ ...report, error: { code: 'EAI_AGAIN' } }).status).toBe('BLOCKED')
  writeFileSync(paths.stdout, JSON.stringify(report))
  expect(evaluate(task, { exit: 1 }, paths, dir).status).toBe('FAIL')
  writeFileSync(paths.stdout, 'PASS\n')
  expect(evaluate(task, { exit: 0 }, paths, dir).status).toBe('BLOCKED')
  expect(() => unitReport({ testResults: [], numTotalTests: 1 }, dir, false)).toThrow('counters')
  expect(() => browserReport({ errors: [{ message: 'fixture' }] }, false)).toThrow('global error')
  expect(manual['product.candidate-scoring']).toBe('NOT_TESTED')
})

test('I5-V08 scoped signatures normalize transient details while preserving different causes and bounded raw offsets', () => {
  const sample = (message) => ({
    'unit.all': { status: 'FAIL', reason: 'CASE_STATUS', observed: [
      { id: expected[0], status: 'FAIL', errors: [message] },
    ] },
  })
  const [a] = failureGroups(sample('/checkout/stack 0xabcdef AssertionError\nexpected 1'), '/checkout')
  const [b] = failureGroups(sample('/checkout/stack 0x123456 AssertionError\nexpected 1'), '/checkout')
  const [c] = failureGroups(sample('/checkout/stack 0xabcdef AssertionError\nexpected 2'), '/checkout')
  expect(a.signature).toBe(b.signature)
  expect(a.signature).not.toBe(c.signature)
  const value = Buffer.from('token ghp_fake\n/home/planner/calendar\n' + '한글 sample\n'.repeat(100))
  const page = excerpt(value, 0, 8192, '/checkout')
  expect(page).toMatchObject({ lines: 40, truncated: true, rawBytes: value.length })
  expect(page.text).toContain('<redacted')
  expect(page.text).not.toContain('ghp_fake')
  expect(page.text).not.toContain('/home/planner')
  expect(excerpt(value, 0, 1, '/checkout').excerptBytes).toBeLessThanOrEqual(1)
  expect(excerpt(value, page.nextOffset, 48, '/checkout').offset).toBe(page.nextOffset)
  expect(() => excerpt(value, 1, 8192, '/checkout')).toThrow()
})

test('I5-V08 compact summaries preserve status and opaque overflow without replaying the raw log', () => {
  const plan = planChanges([], 'FULL', 5)
  const run = { id: fixtureId, gate: 'BLOCKED', exit: 2, plan,
    results: { 'unit.all': { status: 'BLOCKED', reason: 'CASE_SET_MISMATCH', raw: 'sensitive'.repeat(500) } },
    groups: Array.from({ length: 20 }, (_, i) => ({ signature: String(i), task: 'unit.all', status: 'BLOCKED', reason: 'CASE_SET_MISMATCH', count: 1 })),
    metrics: { rawBytes: 9999 } }
  const compact = summary(run)
  expect(compact).toMatchObject({ overflow: 16, statuses: { BLOCKED: 1 }, reasons: ['CASE_SET_MISMATCH'] })
  expect(Buffer.byteLength(JSON.stringify(compact))).toBeLessThan(2048)
  expect(JSON.stringify(compact)).not.toContain('sensitive')
})

test('I5-V09 preserves initial failures and recheck events while rejecting duplicate or partial journal writes', () => {
  const journal = join(temp(), 'events.jsonl')
  const first = { eventId: 'original', status: 'FAIL' }
  const recheck = { eventId: 'recheck', recheckOf: 'original', status: 'PASS' }
  appendEvents(journal, [first])
  const initial = readFileSync(journal, 'utf8')
  appendEvents(journal, [recheck])
  expect(readFileSync(journal, 'utf8')).toBe(initial + JSON.stringify(recheck) + '\n')
  expect(() => appendEvents(journal, [first])).toThrow('Duplicate')
  writeFileSync(journal, '{', { flag: 'a' })
  expect(() => appendEvents(journal, [])).toThrow('Incomplete')
})

test('I5-V09 document check rejects missing relative paths and exposed evidence', () => {
  const { dir, head } = fixtureRepo()
  const ignore = join(dir, '.gitignore')
  writeFileSync(ignore, '.local/\noutput/\n')
  writeFileSync(join(dir, 'README.md'), '[broken](missing.md)\n')
  expect(() => checkDocumentation(dir, sourceState(dir, head))).toThrow('Missing relative Markdown target')
  expect(git(dir, 'check-ignore', '--quiet', '--no-index', '--', '.local/verify/runs/sample/stdout')).toHaveLength(0)
  mkdirSync(join(dir, 'output'))
  writeFileSync(join(dir, 'output', 'staged.txt'), 'synthetic')
  git(dir, 'add', '--force', '--', 'output/staged.txt')
  expect(() => checkDocumentation(dir, sourceState(dir, head))).toThrow('Private evidence path')
})

test('I5-V05 warm receipts depend on original raw proof even after the warm seal is written', () => {
  const store = temp()
  const coldId = '20261201010809-aaaaaaaaaaaa'
  const warmId = '20261201010809-bbbbbbbbbbbb'
  const fakeId = '20261201010809-cccccccccccc'
  const pathFor = id => {
    const dir = join(store, id)
    mkdirSync(join(dir, 'artifacts', 'docs.integrity'), { recursive: true, mode: 0o700 })
    return dir
  }
  const cold = pathFor(coldId)
  const warm = pathFor(warmId)
  const fake = pathFor(fakeId)
  const task = 'docs.integrity'
  const source = { hash: 'a'.repeat(64), changes: [{ status: 'M', paths: ['README.md'] }] }
  const plan = planChanges(source.changes, 'QUICK', 5)
  const base = { exit: 0, gate: 'SCOPED', source, plan, environment: null, phases: {},
    identity: receiptIdentity(source, null, plan) }
  const details = { links: 1, regressions: 0, issue5Events: 0, ignoredPaths: 4 }
  const row = { ...pass, key: receiptTaskKey(registry[task], { ...base, results: {} }), elapsedMs: 3, details }
  seal(fake, { ...base, id: fakeId, results: { [task]: row } })
  expect(() => openRun(store, fakeId)).toThrow('Required raw task proof')
  const coldLog = join(cold, 'artifacts', task, 'stdout')
  writeFileSync(coldLog, JSON.stringify(details), { mode: 0o600 })
  writeFileSync(join(cold, 'artifacts', task, 'stderr'), '', { mode: 0o600 })
  seal(cold, { ...base, id: coldId, results: { [task]: row } })
  seal(warm, { ...base, id: warmId, results: { [task]: { ...row, disposition: 'REUSED', origin: coldId, elapsedMs: 0 } } })
  expect(openRun(store, warmId).result.gate).toBe('SCOPED')
  const reduced = { ...planChanges(source.changes, 'FULL', 5), required: [task] }
  seal(fake, { ...base, gate: 'ELIGIBLE', id: fakeId, plan: reduced,
    identity: receiptIdentity(source, null, reduced), results: { [task]: row } })
  expect(() => openRun(store, fakeId)).toThrow('Invalid completed run plan')
  unlinkSync(coldLog)
  expect(() => openRun(store, warmId)).toThrow('artifact mismatch')
})

test('I5-V04 install identity ignores Vite-generated scratch directories and hashes dependency bytes', () => {
  const dir = temp()
  mkdirSync(join(dir, 'node_modules', 'example'), { recursive: true })
  const dependency = join(dir, 'node_modules/example/index.js')
  writeFileSync(dependency, 'export default 1')
  const exact = installState(dir)
  const scratch = join(dir, 'apps/benchmark/node_modules/.vite-temp')
  mkdirSync(scratch, { recursive: true })
  writeFileSync(join(scratch, 'generated.mjs'), 'generated Vite config')
  expect(installState(dir)).toBe(exact)
  writeFileSync(dependency, 'export default 2')
  expect(installState(dir)).not.toBe(exact)
})

test('I5-V04 observes a tracked file changed and restored between byte checks', async () => {
  const { dir, head } = fixtureRepo()
  const source = sourceState(dir, head)
  let changed = false
  const close = watchSource(dir, source.files, () => { changed = true }, true)
  try {
    const file = join(dir, 'README.md')
    writeFileSync(file, 'changed')
    writeFileSync(file, 'fixture\n')
    for (let attempt = 0; attempt < 25 && !changed; attempt++) await delay(10)
    expect(changed).toBe(true)
    expect(sourceState(dir, head).hash).toBe(source.hash)
  } finally {
    close()
  }
})

test('I5-V06 an owned lease rejects a simultaneous writer and permits a new writer after release', () => {
  const file = join(temp(), 'lease')
  const lease = acquireLease(file)
  try {
    expect(() => acquireLease(file)).toThrow('resource busy')
  } finally {
    closeSync(lease)
  }
  closeSync(acquireLease(file))
})

test('I5-V06 timeout settles when the child only exits after SIGKILL', async () => {
  const dir = temp()
  const result = await runProcess([process.execPath, '-e',
    "process.on('SIGTERM',()=>{}); console.log('ready'); setInterval(()=>{},1000)"],
  { cwd: dir, stdout: join(dir, 'out'), stderr: join(dir, 'err'), timeout: 350, grace: 40 })
  expect(readFileSync(join(dir, 'out'), 'utf8')).toBe('ready\n')
  expect(result).toMatchObject({ reason: 'TIMED_OUT', signal: 'SIGKILL' })
})

test('I5-V06 an actual PID namespace stops a detached browser-shaped descendant on timeout', async () => {
  const dir = temp()
  const escaped = "setTimeout(()=>require('node:fs').writeFileSync('escaped','yes'),1600)"
  const root = "require('node:fs').writeFileSync('started','yes');" +
    "require('node:child_process').spawn(process.execPath,['-e'," + JSON.stringify(escaped) +
    "],{detached:true,stdio:'ignore'}).unref();setInterval(()=>{},1000)"
  const result = await runProcess([
    'unshare', '-Urn', '--pid', '--fork', '--kill-child', '--mount-proc', process.execPath, '-e', root,
  ], { cwd: dir, stdout: join(dir, 'out'), stderr: join(dir, 'err'), timeout: 800, grace: 100 })
  expect(result.reason).toBe('TIMED_OUT')
  expect(existsSync(join(dir, 'started'))).toBe(true)
  await delay(1_850)
  expect(existsSync(join(dir, 'escaped'))).toBe(false)
}, 7_000)

test('I6-V10/I7-V10/I12-V12/I17-V11 binds issues to their checks, observed case prefixes and exact mode', () => {
  for (const number of [6, 7, 8, 12, 17]) {
    const issue = issueVerification[number]
    const plan = planChanges([{ status: 'M', paths: ['packages/ui/src/feedback/client.ts'] }], 'FULL', number)
    expect(exactIssuePlan(plan)).toBe(true)
    expect(Object.keys(issue.acs)).toHaveLength(({ 6: 6, 7: 6, 8: 5, 12: 5, 17: 4 })[number])
    expect(new Set(Object.values(issue.acs).flat())).toEqual(new Set(Object.keys(issue.checks)))
    for (const [identity, tasks] of Object.entries(issue.checks)) {
      const registered = tasks.filter(id => registry[id]).flatMap(id => casesFor(registry[id]))
      if (registered.length) expect(registered.some(([, name]) => name.split(' ')[0].split('/').includes(identity))).toBe(true)
    }
    expect(exactIssuePlan({ ...plan, required: plan.required.filter(task => task !== 'egress.dev') })).toBe(false)
    expect(exactIssuePlan({ ...plan, scope: 'SCOPED' })).toBe(false)
    expect(exactIssuePlan({ ...plan, issue: 123 })).toBe(false)
    if (number === 7) {
      expect(plan.manual[feedbackLive]).toBe('NOT_TESTED')
      expect(exactIssuePlan({ ...plan, manual: {} })).toBe(false)
      expect(plan.required).not.toContain(feedbackLive)
    }
  }
})

test('I8-V01/I8-V15 binds the native extension graph and mandatory Excel and IME checks to exact evidence', () => {
  const actual = JSON.parse(readFileSync(new URL('../../../package-lock.json', import.meta.url), 'utf8'))
  const extensions = ['highlight', 'image', 'table', 'table-of-contents', 'text-align', 'text-style']
  for (const extension of extensions) {
    const name = '@tiptap/extension-' + extension
    expect(actual.packages['apps/doc-tiptap'].dependencies[name]).toBe('3.35.1')
    expect(actual.packages['node_modules/' + name]).toMatchObject({
      version: '3.35.1', license: 'MIT', peerDependencies: { '@tiptap/core': '3.35.1' },
    })
  }
  const plan = planChanges([{ status: 'M', paths: ['apps/doc-tiptap/src/native.ts'] }], 'FULL', 8)
  expect(exactIssuePlan(plan)).toBe(true)
  const deferred = { 'manual.windows-excel': '#24', 'manual.os-ime': '#24' }
  const unmeasured = { 'manual.windows-excel': 'NOT_TESTED', 'manual.os-ime': 'NOT_TESTED' }
  expect(plan.manualRequired).toEqual([])
  expect(plan.manual).toMatchObject(unmeasured)
  expect(plan.deferred).toEqual(deferred)
  expect(exactIssuePlan({ ...plan, manualRequired: Object.keys(deferred) })).toBe(false)
  expect(exactIssuePlan({ ...plan, deferred: { ...deferred, 'manual.os-ime': '#25' } })).toBe(false)
  expect(exactIssuePlan({ ...plan, deferred: undefined })).toBe(false)
  expect(exactIssuePlan({ ...plan, manual: { ...plan.manual, 'manual.os-ime': 'PASS' } })).toBe(false)
  for (const task of Object.keys(deferred)) expect(plan.required).not.toContain(task)
  const run = { id: fixtureId, gate: 'ELIGIBLE', exit: 0, plan, results: {}, groups: [], metrics: {} }
  expect(summary(run)).toMatchObject({ releaseGate: 'ELIGIBLE', deferred, manual: unmeasured })
  expect(summary({ ...run, gate: 'BLOCKED', exit: 2 }).releaseGate).toBe('BLOCKED')
})

test('I13-V17 maps every extended check and keeps synthetic results and manual release evidence separate', () => {
  const path = 'apps/doc-tiptap/src/extended/table.ts'
  const plan = planChanges([{ status: 'M', paths: [path] }], 'FULL', 13)
  const development = planChanges([{ status: 'M', paths: [path] }], 'QUICK', 13)
  expect(exactIssuePlan(development)).toBe(false)
  expect(exactIssuePlan(plan)).toBe(true)
  expect(plan.issueCoverage).toBe('ISSUE_13_TIPTAP_EXTENDED')
  const lock = readFileSync(new URL('../../../package-lock.json', import.meta.url), 'utf8')
  const prefix = '        "@bm/contracts": "1.0.0",\n'
  const edge = '        "@bm/exchange": "1.0.0",\n'
  const issue13 = JSON.parse(lock)
  delete issue13.packages['apps/doc-tiptap'].dependencies['@tiptap/markdown']
  delete issue13.packages['node_modules/@tiptap/markdown']
  delete issue13.packages['node_modules/marked']
  const baseline = (JSON.stringify(issue13, null, 2) + '\n').replace(prefix + edge, prefix)
  expect(baseline).not.toBe(lock)
  expect(createHash('sha256').update(baseline).digest('hex'))
    .toBe('3fbb32614218ae963026b4b81966d657035a6c952b54374cc37eab5cd01ab019')
  expect(Object.keys(plan.issueACs)).toHaveLength(5)
  expect(new Set(Object.values(plan.issueACs).flat())).toEqual(new Set(Object.keys(plan.issueChecks)))
  expect(Object.keys(plan.issueChecks)).toHaveLength(17)
  for (const [id, taskIds] of Object.entries(plan.issueChecks)) {
    const knownCases = taskIds.filter(task => registry[task]).flatMap(task => casesFor(registry[task]))
    if (knownCases.length) expect(knownCases.some(([, name]) => name.split(' ')[0].split('/').includes(id))).toBe(true)
    else expect(taskIds.every(task => plan.manualRequired.includes(task))).toBe(true)
  }
  const pending = ['manual.windows-excel', 'manual.os-ime']
  expect(plan.manualRequired).toEqual(pending)
  expect(pending.map(task => plan.manual[task])).toEqual(['NOT_TESTED', 'NOT_TESTED'])
  expect(exactIssuePlan({ ...plan, manualRequired: [] })).toBe(false)
  expect(exactIssuePlan({ ...plan, required: plan.required.filter(id => id !== 'egress.preview') })).toBe(false)
  expect(exactIssuePlan({ ...plan, manual: { ...plan.manual, 'manual.windows-excel': 'PASS' } })).toBe(false)
  expect(summary({ id: fixtureId, gate: 'ELIGIBLE', exit: 0, plan, results: {}, groups: [], metrics: {} }))
    .toMatchObject({ gate: 'ELIGIBLE', releaseGate: 'BLOCKED' })
})

test('I20-V01/I20-V11/I20-V12 binds the DOC-A export scope and leaves actual IME and admission gates pending', () => {
  const changes = [{ status: 'A', paths: ['apps/doc-tiptap/src/export/local-asset.ts', 'tests/unit/document-export-asset-probe.test.ts'] }]
  const plan = planChanges(changes, 'FULL', 20)
  expect(plan.unresolved).toEqual([])
  expect(exactIssuePlan(plan)).toBe(true)
  expect(exactIssuePlan(planChanges(changes, 'QUICK', 20))).toBe(false)
  expect(plan.issueCoverage).toBe('ISSUE_20_DOC_A_EXPORT')
  expect(Object.keys(plan.issueACs)).toHaveLength(4)
  expect(Object.keys(plan.issueChecks)).toHaveLength(12)
  expect(new Set(Object.values(plan.issueACs).flat())).toEqual(new Set(Object.keys(plan.issueChecks)))
  expect(exactIssuePlan({ ...plan, manualRequired: [] })).toBe(false)
  expect(exactIssuePlan({ ...plan, required: plan.required.filter(id => id !== 'e2e.dev') })).toBe(false)
  expect(plan.admission['DOC-B']).toMatchObject({ eligibility: 'BLOCKED', product: 'NOT_TESTED', issue: 28 })
  expect(summary({ id: fixtureId, gate: 'ELIGIBLE', exit: 0, plan, results: {}, groups: [], metrics: {} }))
    .toMatchObject({ gate: 'ELIGIBLE', releaseGate: 'BLOCKED' })
  const lock = JSON.parse(readFileSync(new URL('../../../package-lock.json', import.meta.url), 'utf8'))
  expect(lock.packages['node_modules/@tiptap/markdown']).toMatchObject({ version: '3.35.1', license: 'MIT' })
  expect(lock.packages['node_modules/marked']).toMatchObject({ version: '17.0.6', license: 'MIT' })
})

test('I22-V01/I22-V08 binds PDF and presentation to discovery and preserves the DOC-B and manual gates', () => {
  const changes = [{ status: 'A', paths: ['apps/doc-tiptap/src/output/print.css', 'tests/e2e/document-output.spec.ts'] }]
  const plan = planChanges(changes, 'FULL', 22)
  expect(plan.unresolved).toEqual([])
  expect(exactIssuePlan(plan)).toBe(true)
  expect(exactIssuePlan(planChanges(changes, 'QUICK', 22))).toBe(false)
  expect(plan.issueCoverage).toBe('ISSUE_22_DOC_A_OUTPUT')
  expect(Object.keys(plan.issueACs)).toHaveLength(4)
  expect(new Set(Object.values(plan.issueACs).flat())).toEqual(new Set(Object.keys(plan.issueChecks)))
  expect(Object.keys(plan.issueChecks)).toHaveLength(8)
  expect(plan.manualRequired).toEqual(['manual.os-ime', 'manual.windows-browser-pdf'])
  expect(exactIssuePlan({ ...plan, manualRequired: [] })).toBe(false)
  expect(exactIssuePlan({ ...plan, required: plan.required.filter(id => id !== 'egress.preview') })).toBe(false)
  expect(plan.admission['DOC-B']).toMatchObject({ eligibility: 'BLOCKED', product: 'NOT_TESTED', issue: 28 })
  expect(summary({ id: fixtureId, gate: 'ELIGIBLE', exit: 0, plan, results: {}, groups: [], metrics: {} }))
    .toMatchObject({ gate: 'ELIGIBLE', releaseGate: 'BLOCKED' })
})
