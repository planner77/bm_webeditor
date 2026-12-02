import { readFileSync, writeFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import { artifactHash, previewBuild, verifiedBuild } from './scripts/local-feedback/context.mjs'
import { feedbackMiddleware } from './scripts/local-feedback/http.mjs'
import { blockedPackage } from './scripts/admission-boundary.mjs'

export function foundationConfig(app) {
  const hub = app === 'hub'
  const workspace = fileURLToPath(new URL('.', import.meta.url)).replaceAll('\\', '/')
  const permissions = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  }
  const basePolicy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'"
  const contentPolicy = hub ? basePolicy : basePolicy + "; style-src-attr 'unsafe-inline'"
  const devPolicy = contentPolicy.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")
    .replace("style-src 'self'", "style-src 'self' 'unsafe-inline'")
  const buildBoundary = {
    name: 'bm-foundation-boundary',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler() {
        return [{
          tag: 'meta', injectTo: 'head-prepend', attrs: {
            'http-equiv': 'Content-Security-Policy',
            content: contentPolicy,
          },
        }]
      },
    },
    generateBundle(_opts, bundle) {
      const graph = Object.values(bundle).flatMap(chunk => chunk.type === 'chunk'
        ? Object.keys(chunk.modules).map(path => relative(process.cwd(), path.replace(/^\0/, '')).replaceAll('\\', '/'))
        : [])
      const denied = graph.find(path => /(?:packages\/exchange|scripts\/local-feedback|node_modules\/(?:parse5|entities))\//.test(path) || blockedPackage.test(path) || hub && /(?:^|\/)@tiptap\//.test(path))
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
    writeBundle(options, bundle) {
      const assets = Object.values(bundle).filter(item => /^(?:index\.html$|assets\/)/.test(item.fileName))
        .map(item => [item.fileName, artifactHash(readFileSync(resolve(options.dir, item.fileName)))])
        .sort(([left], [right]) => left < right ? -1 : left === right ? 0 : 1)
      writeFileSync(resolve(options.dir, 'feedback-build.json'),
        JSON.stringify({ build: verifiedBuild(resolve(workspace)), assets }) + '\n')
    },
  }
  function mountFeedback(server, port, preview) {
    const getBuild = preview ? () => previewBuild(resolve(server.config.root, server.config.build.outDir)) : undefined
    const local = feedbackMiddleware({ root: resolve(workspace), app, port, getBuild })
    server.middlewares.use((request, response, next) => { void local.handle(request, response, next) })
    server.httpServer?.once('close', local.close)
  }
  const feedback = {
    name: 'bm-local-feedback',
    configureServer: server => mountFeedback(server, hub ? 5173 : 5174),
    configurePreviewServer: server => mountFeedback(server, hub ? 4173 : 4174, true),
  }
  return defineConfig({
    plugins: [react(), buildBoundary, feedback],
    envDir: false,
    envPrefix: [],
    server: {
      host: '127.0.0.1', port: hub ? 5173 : 5174, strictPort: true,
      headers: hub ? permissions : { ...permissions, 'Content-Security-Policy': devPolicy },
      fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', workspace + '.local/**', workspace + 'output/**'] },
    },
    preview: { host: '127.0.0.1', port: hub ? 4173 : 4174, strictPort: true, headers: permissions },
  })
}
