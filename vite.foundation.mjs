import { readFileSync, writeFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import { artifactHash, buildInfoAsset, buildRevision, expectedBuildInfo, previewBuild, previewBuildInfo,
  requireReleaseBuildInfo } from './scripts/build-artifact.mjs'
import { feedbackMiddleware } from './scripts/local-feedback/http.mjs'
import { blockedPackage, extendedModule } from './scripts/admission-boundary.mjs'

export function foundationConfig(app) {
  const hub = app === 'hub'
  const workspace = fileURLToPath(new URL('.', import.meta.url)).replaceAll('\\', '/')
  let buildInfo = null
  const identity = {
    name: 'bm-build-identity',
    config(_config, { command, isPreview }) {
      if (isPreview) return
      const building = command === 'build'
      const revision = building ? buildRevision(workspace, process.env) : 'UNKNOWN'
      try {
        buildInfo = expectedBuildInfo(workspace, app, building ? 'production' : 'development', revision)
      } catch (error) {
        if (building) throw error
      }
      return { define: { __BM_BUILD_INFO__: JSON.stringify(buildInfo) } }
    },
  }
  const permissions = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  }
  const basePolicy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'"
  const contentPolicy = hub ? basePolicy : basePolicy.replace("img-src 'self'", "img-src 'self' blob:") + "; style-src-attr 'unsafe-inline'"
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
      const chunks = Object.values(bundle).filter(chunk => chunk.type === 'chunk')
      const normalize = path => relative(process.cwd(), path.replace(/^\0/, '')).replaceAll('\\', '/')
      const modules = chunk => Object.keys(chunk.modules).map(normalize)
      const graph = [...new Set(chunks.flatMap(modules))].sort()
      const denied = graph.find(path => /(?:scripts\/local-feedback|scripts\/local-exchange|node:sqlite)\b/.test(path) ||
        blockedPackage.test(path) || hub && (extendedModule.test(path) || /(?:^|\/)@tiptap\//.test(path)))
      if (denied) this.error('Module outside admission scope: ' + denied)
      for (const chunk of chunks) {
        const external = [...chunk.imports, ...chunk.dynamicImports].find(path => !Object.hasOwn(bundle, path))
        if (external) this.error('External build dependency: ' + external)
      }
      const shell = chunks.find(chunk => chunk.isEntry)
      const native = chunks.find(chunk => chunk.facadeModuleId?.endsWith('/src/editor.tsx'))
      const extended = chunks.find(chunk => chunk.facadeModuleId?.endsWith('/src/extended/entry.tsx'))
      if (!shell || !hub && (!native || !extended || shell.dynamicImports.length !== 2 ||
          ![native.fileName, extended.fileName].every(file => shell.dynamicImports.includes(file)))) {
        this.error('Missing or unexpected mode entry')
      }
      function closure(...roots) {
        const seen = new Set()
        function visit(chunk) {
          if (seen.has(chunk.fileName)) return
          seen.add(chunk.fileName)
          chunk.imports.forEach(file => visit(bundle[file]))
        }
        roots.forEach(visit)
        const files = [...seen].sort()
        return { chunks: files, modules: [...new Set(files.flatMap(file => modules(bundle[file])))].sort() }
      }
      const modes = hub ? { HUB: closure(shell) } : { NATIVE: closure(shell, native), EXTENDED: closure(shell, extended) }
      if (modes.NATIVE?.modules.some(path => extendedModule.test(path)) ||
          !hub && !modes.EXTENDED.modules.some(path => /node_modules\/parse5\//.test(path))) {
        this.error('Clipboard converter crossed the mode boundary')
      }
      for (const [fileName, value] of [
        ['module-graph.json', graph], ['mode-graphs.json', modes], [buildInfoAsset, buildInfo],
      ]) {
        this.emitFile({ type: 'asset', fileName, source: JSON.stringify(value, null, 2) + '\n' })
      }
      for (const fileName of ['LICENSE', 'THIRD_PARTY_NOTICES.txt']) {
        this.emitFile({ type: 'asset', fileName, source: readFileSync(new URL('./' + fileName, import.meta.url)) })
      }
    },
    writeBundle(options, bundle) {
      const assets = Object.values(bundle).filter(item => /^(?:index\.html$|assets\/)/.test(item.fileName))
        .map(item => [item.fileName, artifactHash(readFileSync(resolve(options.dir, item.fileName)))])
        .sort(([left], [right]) => left < right ? -1 : left === right ? 0 : 1)
      writeFileSync(resolve(options.dir, 'feedback-build.json'),
        JSON.stringify({ build: buildInfo.sourceRevision, assets }) + '\n')
    },
  }
  function mountFeedback(server, port, preview) {
    let getBuildInfo = () => buildInfo
    let getBuild = () => getBuildInfo()?.sourceRevision ?? 'UNKNOWN'
    if (preview) {
      const dist = resolve(server.config.root, server.config.build.outDir)
      const releaseRevision = process.env.BM_RELEASE_REVISION
      let expected = null
      try {
        expected = expectedBuildInfo(workspace, app, 'production', releaseRevision ?? 'UNKNOWN')
      } catch (error) {
        if (releaseRevision !== undefined) throw error
      }
      if (releaseRevision !== undefined) {
        if (expected.productVersion !== process.env.BM_RELEASE_PRODUCT_VERSION) throw new Error('Release product version mismatch')
        requireReleaseBuildInfo(dist, expected)
        getBuildInfo = () => {
          try { return requireReleaseBuildInfo(dist, expected) } catch { return null }
        }
      } else {
        getBuildInfo = () => expected && previewBuildInfo(dist, expected)
        getBuild = () => expected ? previewBuild(dist, expected) : 'UNKNOWN'
      }
    }
    const local = feedbackMiddleware({ root: resolve(workspace), app, port, getBuild, getBuildInfo })
    server.middlewares.use((request, response, next) => { void local.handle(request, response, next) })
    server.httpServer?.once('close', local.close)
  }
  const feedback = {
    name: 'bm-local-feedback',
    configureServer: server => mountFeedback(server, hub ? 5173 : 5174),
    configurePreviewServer: server => mountFeedback(server, hub ? 4173 : 4174, true),
  }
  return defineConfig({
    plugins: [react(), identity, buildBoundary, feedback],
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
