import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { isExactRevision, isProductVersion, isReleaseIdentityMatch, parseBuildInfo } from './build-info.mjs'

export const buildInfoAsset = 'assets/bm-build-info.json'
export const appDirectories = { hub: 'apps/benchmark', 'doc-a': 'apps/doc-tiptap' }
const readJson = path => JSON.parse(readFileSync(path, 'utf8'))
const tiptap = '@tiptap/core'

export function verifiedBuild(root) {
  if (!existsSync(join(root, '.git'))) return 'UNKNOWN'
  try {
    const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args], {
      cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
    const status = git('status', '--porcelain', '--untracked-files=normal')
    const sha = git('rev-parse', 'HEAD')
    if (!status && isExactRevision(sha)) return sha
  } catch {}
  return 'UNKNOWN'
}

export function buildRevision(root, { BM_SOURCE_REVISION, BM_PRODUCT_VERSION } = {}) {
  const local = verifiedBuild(root)
  if (BM_SOURCE_REVISION === undefined && BM_PRODUCT_VERSION === undefined) return local
  const { version } = readJson(join(root, 'package.json'))
  if (!isExactRevision(BM_SOURCE_REVISION) || !isProductVersion(version) || version !== BM_PRODUCT_VERSION ||
      (existsSync(join(root, '.git')) && local !== BM_SOURCE_REVISION)) {
    throw new Error('Release arguments do not match the clean source and root product version')
  }
  // Without .git, the release command checks the tar commit before supplying these arguments.
  return BM_SOURCE_REVISION
}

export function expectedBuildInfo(root, app, buildMode, sourceRevision) {
  const directory = appDirectories[app]
  const { version } = readJson(join(root, 'package.json'))
  const lock = readJson(join(root, 'package-lock.json'))
  const workspace = readJson(join(root, directory, 'package.json'))
  if (!isProductVersion(version) || [lock.version, lock.packages?.['']?.version, workspace.version,
    lock.packages?.[directory]?.version].some(candidate => candidate !== version)) {
    throw new Error('Workspace and lock product versions must match root package.json')
  }
  let engineVersion = null
  if (app === 'doc-a') {
    const locked = lock.packages?.['node_modules/' + tiptap]?.version
    const installed = readJson(join(root, 'node_modules', tiptap, 'package.json'))
    const declared = workspace.dependencies?.[tiptap]
    engineVersion = isProductVersion(locked) && installed.name === tiptap && installed.version === locked &&
      lock.packages?.[directory]?.dependencies?.[tiptap] === locked && declared === locked ? locked : 'UNKNOWN'
  }
  const identity = parseBuildInfo({
    schemaVersion: 1, app: app === 'hub' ? 'HUB' : 'DOC-A', productVersion: version,
    sourceRevision, buildMode, engineVersion,
  })
  if (!identity) throw new Error('Invalid build identity')
  return identity
}

export const artifactHash = contents => createHash('sha256').update(contents).digest('hex')

function readArtifact(dist) {
  try {
    const marker = readJson(join(dist, 'feedback-build.json'))
    if (Object.keys(marker).length !== 2 || !(marker.build === 'UNKNOWN' || isExactRevision(marker.build)) ||
        !Array.isArray(marker.assets)) return null
    const expected = new Set(['index.html'])
    const assets = join(dist, 'assets')
    if (existsSync(assets)) {
      if (!lstatSync(assets).isDirectory()) return null
      for (const entry of readdirSync(assets)) expected.add('assets/' + entry)
    }
    for (const entry of marker.assets) {
      if (!Array.isArray(entry) || entry.length !== 2) return null
      const [path, hash] = entry
      if (!/^(?:index\.html|assets\/[a-zA-Z0-9_.-]+)$/.test(path) || !expected.delete(path)) return null
      const file = join(dist, path)
      if (!lstatSync(file).isFile() || artifactHash(readFileSync(file)) !== hash) return null
    }
    if (expected.size) return null
    const identityFile = join(dist, buildInfoAsset)
    const identity = existsSync(identityFile) ? parseBuildInfo(readJson(identityFile)) : null
    if (existsSync(identityFile) &&
        (!identity || identity.buildMode !== 'production' || identity.sourceRevision !== marker.build)) return null
    return { build: marker.build, identity }
  } catch {
    return null
  }
}

function matchesApp(identity, expected) {
  return identity.app === expected.app && identity.productVersion === expected.productVersion &&
    identity.engineVersion === expected.engineVersion
}

export function previewBuild(dist, expected) {
  const artifact = readArtifact(dist)
  if (artifact?.identity && expected && !matchesApp(artifact.identity, expected)) return 'UNKNOWN'
  return artifact?.build ?? 'UNKNOWN'
}

export function previewBuildInfo(dist, expected) {
  const actual = readArtifact(dist)?.identity
  return actual && matchesApp(actual, expected) ? actual : null
}

export function requireReleaseBuildInfo(dist, expected) {
  const actual = previewBuildInfo(dist, expected)
  if (!isReleaseIdentityMatch(actual, expected)) throw new Error('Production build identity or assets do not match release')
  return actual
}
