import { execFileSync, spawnSync } from 'node:child_process'
import { closeSync, mkdtempSync, openSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { verifiedBuild } from './build-artifact.mjs'
import { isExactRevision, isProductVersion } from './build-info.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const [revision, ...extra] = process.argv.slice(2)
if (extra.length || !isExactRevision(revision) || verifiedBuild(root) !== revision) {
  throw new Error('Usage: node scripts/build-release.mjs <exact clean HEAD SHA>')
}
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
const { version } = JSON.parse(git('show', revision + ':package.json'))
if (!isProductVersion(version)) throw new Error('Invalid root product version')
const directory = mkdtempSync(join(tmpdir(), 'bm-issue32-release-'))
try {
  const archive = join(directory, 'source.tar')
  git('archive', '--format=tar', '--output=' + archive, revision)
  const archiveCommit = () => {
    const fd = openSync(archive, 'r')
    try {
      return execFileSync('git', ['get-tar-commit-id'], { stdio: [fd, 'pipe', 'inherit'], encoding: 'utf8' }).trim()
    } finally { closeSync(fd) }
  }
  if (archiveCommit() !== revision) throw new Error('Archive commit differs from requested revision')
  const fd = openSync(archive, 'r')
  try {
    const result = spawnSync('docker', ['build', '--platform', 'linux/amd64',
      '--build-arg', 'BM_SOURCE_REVISION=' + revision, '--build-arg', 'BM_PRODUCT_VERSION=' + version,
      '--tag', 'bm-webeditor:sha-' + revision, '-'], { stdio: [fd, 'inherit', 'inherit'] })
    if (result.error || result.status !== 0) throw new Error('Docker build failed', { cause: result.error })
  } finally { closeSync(fd) }
} finally {
  rmSync(directory, { recursive: true })
}
