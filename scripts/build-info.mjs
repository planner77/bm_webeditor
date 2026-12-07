// Issue #32: Public build identity only. No I/O, credentials or runtime paths.
const keys = ['schemaVersion', 'app', 'productVersion', 'sourceRevision', 'buildMode', 'engineVersion']
const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/

export function isProductVersion(value) {
  if (typeof value !== 'string' || value.length > 128 || value.trim() !== value) return false
  const match = semver.exec(value)
  return Boolean(match && !match[4]?.split('.').some(part => /^0\d+$/.test(part)))
}

export function isExactRevision(value) {
  return typeof value === 'string' && /^[a-f0-9]{40}$/.test(value) && value !== '0'.repeat(40)
}

// Syntactic validity does NOT prove that these values correspond to the artifact.
// Callers must validate the source, lock, OCI metadata and existing asset hashes.
export function parseBuildInfo(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).length !== keys.length || !keys.every(key => Object.hasOwn(value, key))) return null
  if (value.schemaVersion !== 1 || !['HUB', 'DOC-A'].includes(value.app) ||
      !isProductVersion(value.productVersion) ||
      !(isExactRevision(value.sourceRevision) || value.sourceRevision === 'UNKNOWN') ||
      !['development', 'production'].includes(value.buildMode)) return null
  if (value.app === 'HUB' ? value.engineVersion !== null :
      !(isProductVersion(value.engineVersion) || value.engineVersion === 'UNKNOWN')) return null
  return Object.freeze(Object.fromEntries(keys.map(key => [key, value[key]])))
}

// UNKNOWN is a legitimate local diagnostic state, never a release success.
export function isBuildIdentityMatch(actual, expected) {
  const left = parseBuildInfo(actual)
  const right = parseBuildInfo(expected)
  return Boolean(left && right && keys.every(key => left[key] === right[key]))
}

export function isReleaseIdentityMatch(actual, expected) {
  const left = parseBuildInfo(actual)
  return Boolean(left && left.buildMode === 'production' &&
    isExactRevision(left.sourceRevision) && left.engineVersion !== 'UNKNOWN' &&
    isBuildIdentityMatch(left, expected))
}
