import { readFileSync } from 'node:fs'
import { relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import { blockedPackage } from './scripts/admission-boundary.mjs'

export function foundationConfig(app) {
  const hub = app === 'hub'
  const workspace = fileURLToPath(new URL('.', import.meta.url)).replaceAll('\\', '/')
  const permissions = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  }
  const buildBoundary = {
    name: 'bm-foundation-boundary',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler() {
        return [{
          tag: 'meta', injectTo: 'head-prepend', attrs: {
            'http-equiv': 'Content-Security-Policy',
            content: "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'",
          },
        }]
      },
    },
    generateBundle(_opts, bundle) {
      const graph = Object.values(bundle).flatMap(chunk => chunk.type === 'chunk'
        ? Object.keys(chunk.modules).map(path => relative(process.cwd(), path.replace(/^\0/, '')).replaceAll('\\', '/'))
        : [])
      const denied = graph.find(path => blockedPackage.test(path) || hub && /(?:^|\/)@tiptap\//.test(path))
      if (denied) this.error('Module outside admission scope: ' + denied)
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue
        const external = [...chunk.imports, ...chunk.dynamicImports].find(path => !Object.hasOwn(bundle, path))
        if (external) this.error('External build dependency: ' + external)
      }
      this.emitFile({ type: 'asset', fileName: 'module-graph.json', source: JSON.stringify([...new Set(graph)].sort(), null, 2) + '\n' })
      for (const fileName of ['LICENSE', 'THIRD_PARTY_NOTICES.txt']) {
        this.emitFile({ type: 'asset', fileName, source: readFileSync(new URL('./' + fileName, import.meta.url)) })
      }
    },
  }
  return defineConfig({
    plugins: [react(), buildBoundary],
    envDir: false,
    envPrefix: [],
    server: {
      host: '127.0.0.1', port: hub ? 5173 : 5174, strictPort: true, headers: permissions,
      fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', workspace + '.local/**', workspace + 'output/**'] },
    },
    preview: { host: '127.0.0.1', port: hub ? 4173 : 4174, strictPort: true, headers: permissions },
  })
}
