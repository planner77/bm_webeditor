export type BuildInfo = Readonly<{
  schemaVersion: 1
  app: 'HUB' | 'DOC-A'
  productVersion: string
  sourceRevision: string
  buildMode: 'development' | 'production'
  engineVersion: string | null
}>

export function parseBuildInfo(value: unknown): BuildInfo | null
export function isBuildIdentityMatch(actual: unknown, expected: unknown): boolean
