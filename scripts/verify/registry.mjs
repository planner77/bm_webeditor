import { readJson } from './source.mjs'

export const admission = {
  'DOC-A': { eligibility: 'ALLOWED', gate: 'VALIDATION_REQUIRED', evidence: 'FOUNDATION' },
  'DOC-B': { eligibility: 'BLOCKED', gate: 'BLOCKED', issue: 28, runtime: 'BLOCKED', product: 'NOT_TESTED' },
  'SHEET-A': { eligibility: 'BLOCKED', gate: 'BLOCKED', issue: 27, runtime: 'BLOCKED', product: 'NOT_TESTED' },
  'SHEET-B': { eligibility: 'BLOCKED', gate: 'FAIL', issue: 26, runtime: 'BLOCKED', product: 'NOT_TESTED' },
}
const pairs = ['DOC-A', 'DOC-B'].flatMap(doc => ['SHEET-A', 'SHEET-B'].map(sheet => [doc, sheet]))
export const manual = {
  'manual.windows-excel': 'NOT_TESTED',
  'manual.os-ime': 'NOT_TESTED',
  'product.performance': 'NOT_TESTED',
  'product.candidate-scoring': 'NOT_TESTED',
}
export const feedbackLive = 'manual.feedback.github-registration'
const windowsBrowserPdf = 'manual.windows-browser-pdf'
const composeEnvironment = 'manual.compose-environment'
export const manualChecks = { ...manual, [feedbackLive]: 'NOT_TESTED', [windowsBrowserPdf]: 'NOT_TESTED',
  [composeEnvironment]: 'NOT_TESTED' }
const install = ['npm', 'ci', '--strict-peer-deps', '--engine-strict', '--no-audit']
const npm = script => ['npm', '--silent', 'run', script]
const node = (script, ...args) => ['node', 'scripts/' + script, ...args]
const audit = ['npm', 'audit', '--json', '--audit-level=low']
const sbom = ['npm', 'sbom', '--sbom-format', 'cyclonedx']
const offline = { phase: 'offline' }
const connected = { phase: 'connected' }
const dev = { BM_E2E_DEV: '1' }
const gates = ['gh', 'api', 'repos/planner77/bm_webeditor/issues?state=open&per_page=100',
  '--jq', '[.[] | select(.number == 26 or .number == 27 or .number == 28) | {number,body,state}]']
export const tasks = [
  { id: 'docs.integrity', phase: 'host', kind: 'docs' },
  { id: 'admission.gates', phase: 'host', kind: 'gates', fresh: true, command: gates },
  { id: 'install.strict', ...connected, command: install, fresh: true, timeout: 600 },
  { id: 'deps.graph', ...connected, command: ['npm', 'ls', '--all', '--json'], needs: ['install.strict'], kind: 'graph' },
  { id: 'security.audit.all', ...connected, command: audit, needs: ['install.strict'], kind: 'audit', fresh: true, timeout: 300 },
  { id: 'security.audit.prod', ...connected, command: [...audit, '--omit=dev'], needs: ['install.strict'], kind: 'audit', fresh: true, timeout: 300 },
  { id: 'license.sbom.all', ...connected, command: sbom, needs: ['install.strict'], kind: 'sbom' },
  { id: 'license.sbom.prod', ...connected, command: [...sbom, '--omit=dev'], needs: ['install.strict'], kind: 'sbom' },
  { id: 'license.inventory', ...connected, command: node('inspect-foundation-licenses.mjs', '@artifact/inventory'),
    needs: ['install.strict'], kind: 'inventory', fresh: true, timeout: 600 },
  { id: 'offline.install', ...offline, command: [...install, '--offline'], needs: ['install.strict'], fresh: true, timeout: 300 },
  { id: 'offline.graph', ...offline, command: ['npm', 'ls', '--all', '--json'], kind: 'graph', needs: ['offline.install'] },
  { id: 'static.lint', ...offline, command: npm('lint'), needs: ['offline.install'] },
  { id: 'static.types', ...offline, command: npm('typecheck'), needs: ['offline.install'] },
  { id: 'unit.discovery', ...offline, command: ['node', 'node_modules/vitest/vitest.mjs', 'list', '--no-staticParse', '--no-fsModuleCache', '--json'],
    kind: 'unit-list', needs: ['offline.install'] },
  { id: 'unit.all', ...offline, command: [...npm('test:unit'), '--', '--allowOnly=false', '--no-fsModuleCache', '--reporter=json', '--outputFile=@artifact/report.json'],
    kind: 'unit', needs: ['unit.discovery'] },
  { id: 'fixtures.integrity', ...offline, command: npm('fixtures:validate'), needs: ['offline.install'] },
  { id: 'build.hub', ...offline, command: npm('build:hub'), output: 'apps/benchmark/dist', needs: ['offline.install'], fresh: true },
  { id: 'build.doc-a', ...offline, command: npm('build:doc-a'), output: 'apps/doc-tiptap/dist', needs: ['offline.install'], fresh: true },
  { id: 'admission.bundle', ...offline, command: npm('verify:admission'), needs: ['build.hub', 'build.doc-a'] },
  ...['preview', 'dev'].flatMap(mode => {
    const env = mode === 'dev' ? dev : {}
    const port = mode === 'dev' ? '5173' : '4173'
    const needs = mode === 'dev' ? ['offline.install'] : ['admission.bundle']
    const browser = { ...offline, env, timeout: 300 }
    return [
      { id: 'e2e.list.' + mode, ...browser, command: [...npm('test:e2e'), '--', '--list', '--reporter=json'],
        kind: 'browser-list', needs: ['offline.install'] },
      { id: 'e2e.' + mode, ...browser, command: [...npm('test:e2e'), '--', '--reporter=json'], kind: 'browser',
        needs: [...needs, 'e2e.list.' + mode], port, mode, fresh: true },
      { id: 'egress.' + mode, ...offline, command: node('check-runtime-netlog.mjs', 'output/playwright/net-' + mode + '.json', port),
        needs: ['e2e.' + mode], fresh: true },
    ]
  }),
]
export const registry = Object.fromEntries(tasks.map(task => [task.id, task]))

const regressions = {
  'I2-P01': ['install.strict', 'deps.graph', 'static.types', 'unit.all'],
  'I2-P02': ['admission.gates', 'security.audit.all', 'security.audit.prod', 'license.inventory', 'admission.bundle'],
  'I2-P03': ['admission.gates', 'admission.bundle'],
  'I2-P04': ['manual.windows-excel', 'product.performance'],
  'I2-P05': ['offline.install', 'egress.preview', 'egress.dev', 'manual.os-ime'],
  'I3-F01': ['static.types', 'unit.all'],
  'I3-F02': ['e2e.list.preview', 'e2e.preview'],
  'I3-F03': ['egress.preview', 'egress.dev'],
  'I3-F04': ['fixtures.integrity', 'docs.integrity'],
  'I3-F05': ['admission.gates', 'static.lint', 'admission.bundle', 'unit.all'],
  'I3-F06': ['manual.windows-excel', 'manual.os-ime', 'product.performance'],
  'I3-F07': ['e2e.dev'],
  'I3-F08': ['egress.dev'],
  'I3-F09': ['docs.integrity'],
  'I3-F10': ['e2e.preview', 'e2e.dev'],
  'I4-F01': ['static.types', 'unit.all', 'e2e.preview'],
  'I4-F02': ['manual.windows-excel', 'manual.os-ime', 'product.performance'],
  'I4-F03': ['admission.gates', 'admission.bundle', 'unit.all', 'product.candidate-scoring'],
  'I4-F04': ['fixtures.integrity'],
  'I6-F01': ['unit.all', 'e2e.preview', 'e2e.dev'],
  'I6-F02': ['unit.all', 'static.lint', 'admission.bundle'],
  'I6-F04': ['install.strict', 'unit.all', 'docs.integrity'],
  'I6-F03': ['manual.os-ime', 'admission.gates'],
  'I7-F01': [feedbackLive],
  'I7-F02': ['unit.all', 'e2e.dev', 'e2e.preview'],
  'I7-F03': ['unit.all', 'e2e.dev', 'e2e.preview', feedbackLive],
  'I7-F04': ['e2e.preview', 'e2e.dev', 'egress.preview', 'egress.dev'],
  'I12-F01': ['unit.all'],
  'I12-F02': ['e2e.preview', 'e2e.dev'],
  'I12-F03': ['license.inventory', 'security.audit.all', 'security.audit.prod'],
  'I8-F01': ['manual.windows-excel', 'manual.os-ime'],
  'I8-F02': ['e2e.dev', 'e2e.preview', 'unit.all'],
  'I8-F03': ['admission.gates', 'admission.bundle', 'egress.dev', 'egress.preview'],
  'I8-F04': ['license.inventory', 'static.types', 'e2e.list.dev', 'e2e.list.preview'],
  'I8-F05': ['e2e.dev', 'e2e.preview'],
  'I8-F06': ['e2e.dev', 'e2e.preview', 'fixtures.integrity'],
  'I8-F07': ['e2e.dev', 'e2e.preview', 'egress.dev', 'egress.preview'],
  'I8-F08': ['e2e.dev', 'e2e.preview'],
  'I8-F09': ['unit.all', 'docs.integrity', 'e2e.dev', 'e2e.preview'],
  'I13-F01': ['unit.all', 'e2e.dev', 'e2e.preview'],
  'I13-F02': ['e2e.dev', 'e2e.preview'],
  'I13-F03': ['manual.windows-excel', 'manual.os-ime'],
  'I13-F04': ['admission.bundle', 'egress.dev', 'egress.preview', 'unit.all', 'docs.integrity'],
  'I13-F05': ['e2e.dev', 'e2e.preview', 'docs.integrity', 'unit.all'],
  'I17-F01': ['admission.gates', 'unit.all', 'manual.windows-excel', 'manual.os-ime'],
  'I17-F02': ['docs.integrity', 'egress.dev', 'unit.all'],
  'I20-F01': ['install.strict', 'admission.gates', 'static.types'],
  'I20-F02': ['unit.all', 'e2e.dev', 'e2e.preview'],
  'I20-F03': ['admission.gates', 'admission.bundle'],
  'I20-F04': ['manual.os-ime', 'manual.windows-excel', 'e2e.dev'],
  'I20-F05': ['docs.integrity'],
  'I20-F06': ['docs.integrity', 'admission.gates'],
  'I20-F07': ['license.inventory', 'static.types', 'unit.all', 'e2e.dev', 'e2e.preview'],
  'I20-F08': ['unit.all', 'e2e.dev', 'e2e.preview'],
  'I20-F09': ['docs.integrity', 'unit.all', 'e2e.dev', 'e2e.preview'],
  'I20-F10': ['e2e.list.dev', 'e2e.list.preview', 'e2e.dev', 'e2e.preview'],
  'I22-F01': ['install.strict', 'static.types', 'docs.integrity'],
  'I22-F02': ['e2e.dev', 'e2e.preview', windowsBrowserPdf],
  'I22-F03': ['e2e.dev', 'e2e.preview'],
  'I22-F04': ['admission.gates', 'admission.bundle'],
  'I22-F05': ['unit.all', 'e2e.dev', 'e2e.preview', 'manual.os-ime', windowsBrowserPdf],
  'I22-F06': ['docs.integrity'],
  'I22-F07': ['docs.integrity', 'admission.gates'],
  'I22-F08': ['e2e.dev', 'e2e.preview'],
  'I23-F01': ['unit.all', 'e2e.preview'],
  'I23-F02': ['security.audit.all', 'security.audit.prod', 'license.sbom.all'],
  'I23-F03': ['docs.integrity', 'e2e.preview', 'e2e.dev'],
  'I23-F04': ['unit.all'],
  'I23-F05': ['license.inventory', 'license.sbom.all', 'admission.bundle'],
  'I23-F06': ['docs.integrity', composeEnvironment],
  'I32-F01': ['install.strict', 'unit.all'],
  'I32-F02': ['unit.all', 'admission.bundle', 'e2e.dev', 'e2e.preview', 'egress.dev', 'egress.preview'],
  'I32-F03': ['admission.bundle', 'e2e.preview'],
  'I32-F04': ['docs.integrity'],
  'I32-F05': ['admission.gates', 'admission.bundle', 'license.inventory'],
  'I32-F06': ['static.types', 'e2e.dev', 'e2e.preview'],
  'I32-F07': ['unit.discovery', 'unit.all'],
  'I32-F08': ['e2e.list.dev', 'e2e.list.preview', 'e2e.dev', 'e2e.preview'],
  'I32-F09': ['e2e.dev', 'e2e.preview'],
  'I32-F10': ['docs.integrity', 'admission.gates'],
  'I32-F11': ['license.inventory', 'unit.all', 'e2e.dev', 'egress.preview'],
  'I12-F04': ['manual.windows-excel', 'product.candidate-scoring', 'product.performance', 'admission.gates'],
}
export { regressions }

const unit = ['unit.discovery', 'unit.all']
const browser = ['e2e.list.preview', 'e2e.preview', 'e2e.list.dev', 'e2e.dev']
const egress = [...browser, 'egress.preview', 'egress.dev']
const gatesAndProof = ['docs.integrity', 'admission.gates', 'fixtures.integrity', 'admission.bundle']
const clipboardDependencies = ['install.strict', 'deps.graph', 'security.audit.all', 'security.audit.prod',
  'license.sbom.all', 'license.sbom.prod', 'license.inventory', 'offline.install', 'offline.graph']

export const issueVerification = {
  13: {
    coverage: 'ISSUE_13_TIPTAP_EXTENDED',
    acs: {
      1: ['I13-V01', 'I13-V02', 'I13-V03', 'I13-V04', 'I13-V05', 'I13-V06', 'I13-V07',
        'I13-V10', 'I13-V11', 'I13-V14', 'I13-V15', 'I13-V17'],
      2: ['I13-V03', 'I13-V04', 'I13-V05', 'I13-V06', 'I13-V07', 'I13-V08', 'I13-V09',
        'I13-V10', 'I13-V11', 'I13-V13', 'I13-V14'],
      3: ['I13-V02', 'I13-V04', 'I13-V06', 'I13-V08', 'I13-V09', 'I13-V10',
        'I13-V11', 'I13-V12', 'I13-V13', 'I13-V15', 'I13-V16'],
      4: ['I13-V01', 'I13-V13', 'I13-V14', 'I13-V15', 'I13-V16', 'I13-V17'],
      5: ['I13-V01', 'I13-V17'],
    },
    checks: {
      'I13-V01': [...clipboardDependencies, ...gatesAndProof, ...egress],
      'I13-V02': browser, 'I13-V03': browser, 'I13-V04': browser, 'I13-V05': browser,
      'I13-V06': browser, 'I13-V07': browser, 'I13-V08': [...browser, ...unit],
      'I13-V09': [...browser, ...unit], 'I13-V10': browser, 'I13-V11': browser,
      'I13-V12': [...browser, ...unit], 'I13-V13': [...egress, ...unit], 'I13-V14': browser,
      'I13-V15': ['manual.windows-excel'], 'I13-V16': ['manual.os-ime'],
      'I13-V17': [...unit, ...browser, ...gatesAndProof, 'static.types', 'static.lint'],
    },
    manual: { 'manual.windows-excel': manual['manual.windows-excel'], 'manual.os-ime': manual['manual.os-ime'] },
    manualRequired: ['manual.windows-excel', 'manual.os-ime'],
  },
  20: {
    coverage: 'ISSUE_20_DOC_A_EXPORT',
    acs: {
      1: ['I20-V01', 'I20-V02', 'I20-V03', 'I20-V04', 'I20-V05', 'I20-V09', 'I20-V10'],
      2: ['I20-V06', 'I20-V07', 'I20-V08', 'I20-V09', 'I20-V10'],
      3: ['I20-V01', 'I20-V02', 'I20-V05', 'I20-V08', 'I20-V11'],
      4: ['I20-V10', 'I20-V11', 'I20-V12'],
    },
    checks: {
      'I20-V01': [...clipboardDependencies, ...gatesAndProof, ...egress, ...unit],
      'I20-V02': browser, 'I20-V03': browser, 'I20-V04': browser,
      'I20-V05': [...browser, ...unit], 'I20-V06': egress,
      'I20-V07': [...browser, ...unit], 'I20-V08': browser,
      'I20-V09': [...egress, ...unit], 'I20-V10': [...browser, 'manual.os-ime'],
      'I20-V11': [...gatesAndProof, ...unit],
      'I20-V12': [...clipboardDependencies, ...gatesAndProof, ...egress, ...unit, 'static.types', 'static.lint', 'manual.os-ime'],
    },
    manual: { 'manual.os-ime': manual['manual.os-ime'] },
    manualRequired: ['manual.os-ime'],
    deferred: { 'manual.windows-excel': '#24', 'exchange.live-engine-combinations': '#18 and #19' },
  },
  22: {
    coverage: 'ISSUE_22_DOC_A_OUTPUT',
    acs: {
      1: ['I22-V01', 'I22-V02', 'I22-V03', 'I22-V04', 'I22-V05', 'I22-V06'],
      2: ['I22-V01', 'I22-V02', 'I22-V03', 'I22-V04', 'I22-V05', 'I22-V06', 'I22-V07'],
      3: ['I22-V08'],
      4: ['I22-V01', 'I22-V07', 'I22-V08'],
    },
    checks: {
      'I22-V01': [...clipboardDependencies, ...gatesAndProof, ...egress, ...unit],
      'I22-V02': unit, 'I22-V03': browser, 'I22-V04': [...browser, windowsBrowserPdf],
      'I22-V05': browser, 'I22-V06': [...browser, 'manual.os-ime'],
      'I22-V07': [...egress, ...unit],
      'I22-V08': [...clipboardDependencies, ...gatesAndProof, ...egress, ...unit, 'static.types', 'static.lint'],
    },
    manual: { 'manual.os-ime': manual['manual.os-ime'], [windowsBrowserPdf]: manualChecks[windowsBrowserPdf] },
    manualRequired: ['manual.os-ime', windowsBrowserPdf],
    deferred: { 'manual.windows-excel': '#24', 'exchange.live-engine-combinations': '#18 and #19' },
  },
  32: {
    coverage: 'ISSUE_32_BUILD_IDENTITY',
    acs: {
      1: ['I32-V04', 'I32-V05', 'I32-V11'],
      2: ['I32-V01', 'I32-V03', 'I32-V04', 'I32-V08'],
      3: ['I32-V01', 'I32-V02', 'I32-V03', 'I32-V07', 'I32-V08', 'I32-V10'],
      4: ['I32-V05', 'I32-V06'],
      5: ['I32-V03', 'I32-V06', 'I32-V07', 'I32-V08', 'I32-V09', 'I32-V10'],
      6: ['I32-V09', 'I32-V10', 'I32-V11', 'I32-V12'],
    },
    checks: {
      'I32-V01': unit, 'I32-V02': [...unit, 'build.hub', 'build.doc-a'],
      'I32-V03': [...unit, ...browser, 'admission.bundle'],
      'I32-V04': browser, 'I32-V05': browser, 'I32-V06': [...unit, ...browser],
      'I32-V07': [...egress, 'admission.gates', 'admission.bundle'],
      'I32-V08': ['build.hub', 'build.doc-a', 'admission.bundle', 'e2e.preview'],
      'I32-V09': [...clipboardDependencies, ...gatesAndProof, ...egress, ...unit, 'static.types', 'static.lint'],
      'I32-V10': ['admission.gates'], 'I32-V11': ['docs.integrity'], 'I32-V12': ['docs.integrity'],
    },
    deferred: {
      'manual.os-ime': '#24',
      'manual.windows-excel': '#24',
      'release.docker-image': 'I32-V02/V08: exact archive, image scan and isolated Docker/browser smoke',
      'release.operator-review': 'I32-V09: independent read-only review',
      'release.publication': 'I32-V10: authorized manual main and GHCR transaction',
      'release.owner-final': 'I32-V11/V12: actual receipts, cleanup and Owner FINAL',
    },
  },
  23: { coverage: 'ISSUE_23_ADMITTED_CONTAINER_BASELINE' },
  8: {
    coverage: 'ISSUE_8_TIPTAP_NATIVE',
    acs: {
      1: ['I8-V01', 'I8-V02', 'I8-V03', 'I8-V04', 'I8-V05', 'I8-V06', 'I8-V07', 'I8-V08', 'I8-V09', 'I8-V11', 'I8-V12', 'I8-V13'],
      2: ['I8-V02', 'I8-V04', 'I8-V07', 'I8-V08', 'I8-V09', 'I8-V10', 'I8-V14'],
      3: ['I8-V13'],
      4: ['I8-V01', 'I8-V03', 'I8-V04', 'I8-V05', 'I8-V06', 'I8-V08', 'I8-V11', 'I8-V12', 'I8-V13', 'I8-V14', 'I8-V15'],
      5: ['I8-V01', 'I8-V15'],
    },
    checks: {
      'I8-V01': [...clipboardDependencies, ...gatesAndProof, ...egress, ...unit],
      'I8-V02': browser, 'I8-V03': browser, 'I8-V04': browser, 'I8-V05': browser,
      'I8-V06': browser, 'I8-V07': browser, 'I8-V08': browser, 'I8-V09': browser,
      'I8-V10': [...browser, ...unit], 'I8-V11': egress, 'I8-V12': browser,
      'I8-V13': ['manual.windows-excel'], 'I8-V14': ['manual.os-ime'],
      'I8-V15': [...unit, ...browser, ...gatesAndProof, 'static.types', 'static.lint'],
    },
    manual: { 'manual.windows-excel': manual['manual.windows-excel'], 'manual.os-ime': manual['manual.os-ime'] },
    manualRequired: [],
    deferred: { 'manual.windows-excel': '#24', 'manual.os-ime': '#24' },
  },
  7: {
    coverage: 'ISSUE_7_FEEDBACK_REGISTRATION',
    acs: {
      1: ['I7-V01', 'I7-V02', 'I7-V04', 'I7-V05', 'I7-V06', 'I7-V07', 'I7-V08', 'I7-V09'],
      2: ['I7-V01', 'I7-V03', 'I7-V05', 'I7-V06', 'I7-V07', 'I7-V08', 'I7-V09'],
      3: ['I7-V02', 'I7-V03', 'I7-V07', 'I7-V09'],
      4: ['I7-V03', 'I7-V04', 'I7-V08', 'I7-V09'],
      5: ['I7-V10'], 6: ['I7-V10'],
    },
    checks: {
      'I7-V01': unit, 'I7-V02': unit, 'I7-V03': unit, 'I7-V04': unit, 'I7-V05': unit,
      'I7-V06': unit, 'I7-V07': unit, 'I7-V08': egress, 'I7-V09': [feedbackLive],
      'I7-V10': [...unit, ...gatesAndProof, ...clipboardDependencies, ...egress],
    },
    manual: { [feedbackLive]: manualChecks[feedbackLive] },
    deferred: { [feedbackLive]: 'Separate Owner-approved manual synthetic GitHub registration' },
  },
  17: {
    coverage: 'ISSUE_17_TABLE_EXCHANGE',
    acs: {
      1: ['I17-V01', 'I17-V02', 'I17-V03', 'I17-V04', 'I17-V05', 'I17-V10'],
      2: ['I17-V01', 'I17-V03', 'I17-V04', 'I17-V05', 'I17-V06', 'I17-V07', 'I17-V08'],
      3: ['I17-V04', 'I17-V07', 'I17-V09', 'I17-V10'],
      4: ['I17-V11'],
    },
    checks: {
      'I17-V01': unit, 'I17-V02': unit, 'I17-V03': unit, 'I17-V04': unit, 'I17-V05': unit,
      'I17-V06': unit, 'I17-V07': unit, 'I17-V08': unit, 'I17-V09': [...unit, ...gatesAndProof],
      'I17-V10': unit, 'I17-V11': [...unit, ...gatesAndProof, ...clipboardDependencies, ...egress],
    },
    deferred: { 'exchange.live-engine-combinations': '#18 and #19', 'manual.windows-excel': '#24', 'manual.os-ime': '#24' },
  },
  5: { coverage: 'ISSUE_5_FOUNDATION' },
  6: {
    coverage: 'ISSUE_6_FEEDBACK',
    acs: {
      1: ['I6-V01', 'I6-V05', 'I6-V06'], 2: ['I6-V02', 'I6-V03', 'I6-V05', 'I6-V09'],
      3: ['I6-V01', 'I6-V02', 'I6-V04', 'I6-V08'], 4: ['I6-V05', 'I6-V06', 'I6-V07', 'I6-V08', 'I6-V09'],
      5: ['I6-V10'], 6: ['I6-V10'],
    },
    checks: {
      'I6-V01': unit, 'I6-V02': unit, 'I6-V03': unit, 'I6-V04': unit, 'I6-V05': browser, 'I6-V06': browser,
      'I6-V07': browser, 'I6-V08': egress, 'I6-V09': unit, 'I6-V10': [...unit, ...gatesAndProof],
    },
    deferred: { 'manual.os-ime': '#8 and candidate issues', 'manual.windows-excel': '#24', 'feedback.github-registration': '#7' },
  },
  12: {
    coverage: 'ISSUE_12_CLIPBOARD',
    acs: {
      1: ['I12-V01', 'I12-V02', 'I12-V03', 'I12-V04', 'I12-V05', 'I12-V06', 'I12-V07', 'I12-V08', 'I12-V10'],
      2: ['I12-V01', 'I12-V08', 'I12-V09'], 3: ['I12-V07', 'I12-V09', 'I12-V10', 'I12-V11'],
      4: ['I12-V11', 'I12-V12'], 5: ['I12-V12'],
    },
    checks: {
      'I12-V01': unit, 'I12-V02': unit, 'I12-V03': unit, 'I12-V04': unit, 'I12-V05': unit, 'I12-V06': unit,
      'I12-V07': unit, 'I12-V08': unit, 'I12-V09': egress, 'I12-V10': unit,
      'I12-V11': [...unit, ...gatesAndProof, ...clipboardDependencies], 'I12-V12': [...unit, ...gatesAndProof],
    },
    deferred: { 'manual.windows-excel': '#24', 'manual.os-ime': '#13 through #16',
      'product.performance': '#21 and #24', 'product.candidate-scoring': '#24 and #25' },
  },
}

export function exactIssuePlan(plan) {
  const issue = issueVerification[plan.issue]
  return plan.scope === 'EXACT' && Boolean(issue) && issue.coverage === plan.issueCoverage && !plan.unresolved.length &&
    JSON.stringify(plan.manualRequired) === JSON.stringify(issue.manualRequired) &&
    Object.entries(issue.deferred ?? {}).every(([task, followup]) => plan.deferred?.[task] === followup) &&
    Object.values(issue.checks ?? {}).flat().every(task =>
      registry[task] ? plan.required.includes(task) : Object.hasOwn(issue.manual ?? {}, task) && plan.manual?.[task] === issue.manual[task])
}

const docOnly = /^(?:README\.md|docs\/[^/]+\.md|docs\/exec-plans\/active\/[^/]+\.md)$/
const policyDoc = /(?:FAILURE_ANALYSIS|REGRESSION_INDEX|ISSUE_5|CANDIDATE|SECURITY|LICENSE|NOTICE)/i
const mapped = /^(?:[.](?:dockerignore|gitattributes|gitignore|npmrc|nvmrc|env[.]example)|Dockerfile|AGENTS[.]md|DESIGN[.]md|README[.]md|LICENSE|THIRD_PARTY_NOTICES[.]txt|package(?:-lock)?[.]json|tsconfig[.]json|vitest[.]config[.]ts|playwright[.]config[.]mjs|vite[.]foundation[.]mjs|apps\/(?:doc-tiptap|benchmark)\/.+|packages\/(?:contracts|fixtures|ui|exchange)\/.+|scripts\/(?:(?:verify|feedback|local-feedback|local-exchange)\/.+|[^/]+[.](?:mjs|d\.mts|py))|tests\/(?:unit\/document-export-[^/]+\.test\.ts|unit\/(?:contracts|fixtures|verify|clipboard|feedback|exchange|build-info)\/.+|e2e\/.+|manual\/.+)|docs\/.+[.]md)$/
const docAExtendedResults = 'docs/benchmark/doc-tiptap-extended/RESULTS.json'
const app = /^apps\/doc-tiptap\/(?:src\/(?:(?:extended|output)\/)?[^/]+\.(?:[cm]?[jt]sx?|css)|index\.html)$/
const direct = ['docs.integrity', 'admission.gates', 'static.lint', 'static.types', 'unit.all', 'fixtures.integrity',
  'admission.bundle', 'egress.preview', 'egress.dev']

export function planChanges(changes, mode, issue) {
  const paths = [...new Set(changes.flatMap(change => change.paths))].sort()
  const unresolved = paths.filter(path => !mapped.test(path) && path !== docAExtendedResults)
  const uncertain = changes.some(change => /^(?:[?RCDTUXB])/.test(change.status))
  const docs = paths.length > 0 && paths.every(path => docOnly.test(path) && !policyDoc.test(path))
  const editor = paths.length > 0 && paths.every(path => app.test(path))
  const verification = issueVerification[issue]
  const full = mode === 'FULL' || !paths.length || uncertain || (!docs && !editor) || (verification && mode !== 'QUICK')
  const reason = full ? 'FULL policy, common or uncertain impact' : docs ? 'Documentation only' : 'DOC-A and its hub consumer'
  const selected = new Set()
  function add(id) {
    if (selected.has(id)) return
    selected.add(id)
    for (const need of registry[id].needs ?? []) add(need)
  }
  for (const id of full ? tasks.map(task => task.id) : docs && mode === 'QUICK' ? ['docs.integrity'] :
    [...(docs ? ['docs.integrity', 'admission.gates', 'static.lint', 'static.types', 'unit.all'] : direct),
      ...(mode === 'VERIFY' ? ['deps.graph', 'offline.graph'] : [])]) add(id)
  const required = tasks.map(task => task.id).filter(id => selected.has(id))
  return {
    mode, effectiveMode: full ? 'FULL' : mode, scope: mode === 'QUICK' ? 'SCOPED' : 'EXACT',
    risk: full ? 'HIGH' : docs ? 'LOW' : 'MEDIUM', reason, paths, unresolved, required,
    excluded: Object.fromEntries(tasks.filter(task => !selected.has(task.id)).map(task => [task.id, reason])),
    candidates: full || editor ? Object.keys(admission) : [],
    pairs: full || editor ? pairs : [], productModes: ['NATIVE', 'EXTENDED'], admission,
    manual: { ...manual, ...verification?.manual }, issue, issueCoverage: verification?.coverage ?? 'UNREGISTERED_ISSUE',
    ...(verification?.manualRequired ? { manualRequired: verification.manualRequired } : {}),
    ...(verification?.checks ? { issueChecks: verification.checks, issueACs: verification.acs, deferred: verification.deferred } : {}),
  }
}

export function casesFor(task, file = new URL('./cases.json', import.meta.url)) {
  const cases = readJson(file)
  if (task.kind?.startsWith('unit')) return cases.unit
  if (task.kind?.startsWith('browser')) return cases.browser
  return []
}
