export const extendedModule = /(?:^|\/)src\/export\/(?:local-asset|asset-probe)\.ts$|(?:^|\/)(?:src\/(?:extended|output)|packages\/exchange|node_modules\/(?:parse5|entities|marked|@tiptap\/markdown))\//
export const blockedPackage = /(?:@(?:ckeditor(?:5)?|univer(?:js)?|fortune-sheet|tiptap-pro|tiptap-cloud)\/|\b(?:ckeditor5|luckysheet|universheet|fortunesheet|tiptap-pro|tiptap-cloud)(?:[/@.-]|$)|@tiptap\/[^/]*(?:premium|extension-pages|collaboration|ai-toolkit))/i

const feedbackClient = 'packages/ui/src/feedback/client.ts'
const fixedCall = "fetch(endpoint + path, { ...init, credentials: 'omit', redirect: 'error', cache: 'no-store' })"
function feedbackFetch(text, parseSync) {
  if (!parseSync) {
    if (!/^const endpoint = '\/api\/feedback\/v1\/'$/m.test(text) || text.split(/\bfetch\b/).length !== 2) return ''
    return text.replace(fixedCall, '')
  }
  const parsed = parseSync(feedbackClient, text)
  if (parsed.errors.length) return ''
  const endpoint = parsed.program.body.flatMap(node => node.type === 'VariableDeclaration' && node.kind === 'const' ? node.declarations : [])
    .filter(node => node.id.type === 'Identifier' && node.id.name === 'endpoint' && node.init?.value === '/api/feedback/v1/')
  if (endpoint.length !== 1) return ''
  const matches = []
  const visit = node => {
    if (!node || typeof node !== 'object') return
    if (node.type === 'Identifier' && node.name === 'fetch') matches.push(node)
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(visit)
      else if (value && typeof value === 'object') visit(value)
    }
  }
  visit(parsed.program)
  if (matches.length !== 1) return ''
  const from = matches[0].start
  if (!text.startsWith(fixedCall, from)) return ''
  return text.slice(0, from) + text.slice(from + fixedCall.length)
}

export function checkRuntimeSource(text, area, path, parseSync) {
  const problems = []
  const extended = area === 'doc-a' && /^apps\/doc-tiptap\/src\/extended\//.test(path ?? '')
  const entry = area === 'doc-a' && path === 'apps/doc-tiptap/src/main.tsx'
  const exchangeExport = /^@bm\/exchange(?:\/(?:browser|table))?$/
  const staticModule = /\b(?:import|export)\s+(?:(?:[^"'();]+?\s+from)\s*)?['"]([^'"\r\n]+)['"]/g
  const dynamicModule = /\bimport\s*\(\s*([^)]*)\)/g
  for (const [, specifier] of text.matchAll(staticModule)) {
    if (blockedPackage.test(specifier) || area !== 'doc-a' && specifier.startsWith('@tiptap/') || area !== 'exchange' && /(?:@bm\/exchange|packages\/exchange|local-feedback|^parse5$|^entities$)/.test(specifier) &&
        !(extended && exchangeExport.test(specifier)) ||
        !extended && specifier === '@tiptap/markdown' ||
        !extended && /(?:^|\/)extended\//.test(specifier) || /^(?:[a-z]+:|\/\/)/i.test(specifier)) {
      problems.push('module outside admission scope: ' + specifier)
    }
  }
  for (const [, argument] of text.matchAll(dynamicModule)) {
    if (!entry || !/^(['"])\.\/(?:editor|extended\/entry)\1\s*$/.test(argument)) problems.push('dynamic resolver outside admission scope')
  }
  if (/\b(?:require|eval|Function)\s*\(|import\.meta\.glob\s*\(/.test(text)) problems.push('unsupported dynamic code loader')
  const networkSource = path === feedbackClient ? feedbackFetch(text, parseSync) : text
  if (!networkSource && text || /\b(?:fetch|WebSocket|EventSource|XMLHttpRequest|sendBeacon|Worker|SharedWorker)\s*\(|\bserviceWorker\s*\.\s*register\s*\(/.test(networkSource)) {
    problems.push('runtime networking or worker outside Foundation scope')
  }
  return problems
}
