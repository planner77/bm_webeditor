export const blockedPackage = /(?:@(?:ckeditor(?:5)?|univer(?:js)?|fortune-sheet|tiptap-pro|tiptap-cloud)\/|\b(?:ckeditor5|luckysheet|universheet|fortunesheet|tiptap-pro|tiptap-cloud)(?:[/@.-]|$)|@tiptap\/[^/]*(?:premium|extension-pages|collaboration|ai-toolkit))/i

export function checkRuntimeSource(text, area) {
  const problems = []
  const staticModule = /\b(?:import|export)\s+(?:(?:[^"'();]+?\s+from)\s*)?['"]([^'"\r\n]+)['"]/g
  const dynamicModule = /\bimport\s*\(\s*([^)]*)\)/g
  for (const [, specifier] of text.matchAll(staticModule)) {
    if (blockedPackage.test(specifier) || area !== 'doc-a' && specifier.startsWith('@tiptap/') || /^(?:[a-z]+:|\/\/)/i.test(specifier)) {
      problems.push('module outside admission scope: ' + specifier)
    }
  }
  for (const [, argument] of text.matchAll(dynamicModule)) {
    if (area !== 'doc-a' || !/^(['"])\.\/editor\1\s*$/.test(argument)) problems.push('dynamic resolver outside admission scope')
  }
  if (/\b(?:require|eval|Function)\s*\(|import\.meta\.glob\s*\(/.test(text)) problems.push('unsupported dynamic code loader')
  if (/\b(?:fetch|WebSocket|EventSource|XMLHttpRequest|sendBeacon|Worker|SharedWorker)\s*\(|\bserviceWorker\s*\.\s*register\s*\(/.test(text)) {
    problems.push('runtime networking or worker outside Foundation scope')
  }
  return problems
}
