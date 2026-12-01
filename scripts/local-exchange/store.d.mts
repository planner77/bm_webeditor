import type { RevisionStorage } from '@bm/exchange/table'

export function openExchangeStore(root: string, filename?: string): RevisionStorage & {
  backupTo(name: string): Promise<void>
  close(): void
}
