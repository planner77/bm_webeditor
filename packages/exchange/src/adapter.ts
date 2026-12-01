import { candidateIds, checked, failure, immutableJson, reject, success } from '@bm/contracts'
import type { ClipboardAdapter, Json, Loss, NeutralTable, Range } from '@bm/contracts'
import { display, loss, readPayload, requireTable } from './common'
import { readHtml } from './html'
import { serializeTable } from './serialize'
import { compareGrid, readTsv, requireSameTsv, tsvTable } from './tsv'

export type ClipboardSource =
  | { kind: 'EXCEL'; evidence: 'SYNTHETIC' | 'USER_DECLARED' | 'OBSERVED'; range?: Range }
  | { kind: 'NATIVE' | 'EXTENDED'; evidence: 'SYNTHETIC' | 'OBSERVED'; engineId: NonNullable<NeutralTable['source']['engineId']>; range?: Range }

export function createClipboardAdapter(source?: ClipboardSource): ClipboardAdapter {
  const sourceResult = checked(source ?? null, value => {
    if (!value || typeof value !== 'object' || !source) reject('UNSUPPORTED', ['source'])
    const input = value as unknown as ClipboardSource
    const excel = input.kind === 'EXCEL'
    const allowed = excel ? ['SYNTHETIC', 'USER_DECLARED', 'OBSERVED'] : ['SYNTHETIC', 'OBSERVED']
    const keys = excel ? ['kind', 'evidence', 'range'] : ['kind', 'evidence', 'range', 'engineId']
    if (!['EXCEL', 'NATIVE', 'EXTENDED'].includes(input.kind) || !allowed.includes(input.evidence) ||
        Object.keys(input).some(key => !keys.includes(key)) ||
        input.kind !== 'EXCEL' && !candidateIds.includes(input.engineId)) reject('UNSUPPORTED', ['source'])
    return structuredClone(input)
  })
  const provenance = sourceResult.ok ? sourceResult.value : null
  return {
    validatePayload(input) {
      const result = readPayload(input)
      if (!result.ok) return result
      if (!provenance || provenance.kind !== result.value.metadata.source) return failure('UNSUPPORTED', ['source'])
      return success(result.value.metadata)
    },
    extract(input, mode) {
      if (mode !== 'EXTENDED') return failure('ORDER', ['mode'])
      const payload = readPayload(input)
      if (!payload.ok) return payload
      if (!provenance || provenance.kind !== payload.value.metadata.source) return failure('UNSUPPORTED', ['source'])
      return checked(null, () => {
        const content = payload.value.content
        const html = content['text/html']
        const tsv = content['text/tab-separated-values']
        const plain = content['text/plain']
        const grid = tsv === undefined && plain === undefined ? undefined : readTsv(tsv ?? plain!)
        if (tsv !== undefined && plain !== undefined) requireSameTsv(grid!, readTsv(plain))
        const losses: Loss[] = []
        const parsed = html === undefined ? undefined : readHtml(html, losses)
        const values = parsed?.content ?? tsvTable(grid!, losses)
        if (parsed && grid) compareGrid(values.cells, grid, values.rows, values.cols, parsed.protectedCells, cell => display(cell.value))
        const hasRange = provenance.range !== undefined
        const range = provenance.range ?? { startRow: 0, startCol: 0, endRow: values.rows - 1, endCol: values.cols - 1 }
        if (!hasRange) losses.push(loss('RELATIVE_RANGE', 'source.range', 'Used zero-based relative coordinates'))
        const table = requireTable({
          schemaVersion: 1, ...values,
          source: { kind: provenance.kind, provenance: provenance.evidence, version: 'clipboard-v1', range,
            ...(provenance.kind === 'EXCEL' ? {} : { engineId: provenance.engineId, mode: provenance.kind }) },
        })
        return immutableJson({ table, losses } as unknown as Json) as unknown as { table: NeutralTable; losses: readonly Loss[] }
      })
    },
    serialize(input, mode) {
      if (mode !== 'EXTENDED') return failure('ORDER', ['mode'])
      return checked(null, () => serializeTable(requireTable(input)))
    },
  }
}
