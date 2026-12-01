import { clipboardMimeTypes, failure, success } from '@bm/contracts'
import type { ClipboardPayload, InputSource, Mode, NeutralTable } from '@bm/contracts'
import { byteLength, inputLimit, readPayload } from './common'
import { createClipboardAdapter } from './adapter'

export interface ClipboardInteraction {
  secure: boolean
  trusted: boolean
  userActivation: boolean
  permission: ClipboardPayload['metadata']['permission']
}

function gate(context: ClipboardInteraction) {
  if (!context.secure) return failure('UNSUPPORTED', ['secureContext'])
  if (!context.trusted || !context.userActivation) return failure('ORDER', ['gesture'])
  if (context.permission !== 'granted') return failure('BLOCKED', ['permission'])
}

export function readTransfer(transfer: DataTransfer, source: InputSource) {
  const content: Partial<Record<typeof clipboardMimeTypes[number], string>> = {}
  const formats: { mime: typeof clipboardMimeTypes[number]; bytes: number }[] = []
  let total = 0
  for (const mime of clipboardMimeTypes) {
    if (!transfer.types.includes(mime)) continue
    const value = transfer.getData(mime)
    if (value.length > inputLimit - total) return failure('LIMIT', ['content'])
    const bytes = byteLength(value)
    total += bytes
    if (total > inputLimit) return failure('LIMIT', ['content'])
    content[mime] = value
    formats.push({ mime, bytes })
  }
  if (!formats.length || transfer.files.length) return failure('UNSUPPORTED', ['formats'])
  return readPayload({ metadata: { source, permission: 'granted', formats }, content })
}

function liveContext(event: ClipboardEvent, permission: ClipboardInteraction['permission']): ClipboardInteraction {
  return { secure: globalThis.isSecureContext, trusted: event.isTrusted,
    userActivation: globalThis.navigator?.userActivation?.isActive === true, permission }
}

export function readPaste(event: ClipboardEvent, source: InputSource, permission: ClipboardInteraction['permission']) {
  const denied = gate(liveContext(event, permission))
  if (denied) return denied
  if (event.type !== 'paste' || !event.clipboardData) return failure('UNSUPPORTED', ['event'])
  return readTransfer(event.clipboardData, source)
}

export function writeCopy(event: ClipboardEvent, table: NeutralTable, mode: Mode, permission: ClipboardInteraction['permission']) {
  const denied = gate(liveContext(event, permission))
  if (denied) return denied
  if (event.type !== 'copy' || !event.cancelable || !event.clipboardData) return failure('UNSUPPORTED', ['event'])
  const converted = createClipboardAdapter().serialize(table, mode)
  if (!converted.ok) return converted
  const { payload, losses } = converted.value
  const transfer = event.clipboardData
  const formats = payload.metadata.formats.map(({ mime }) => mime)
  const existing = new Map(formats.filter(mime => transfer.types.includes(mime)).map(mime => [mime, transfer.getData(mime)]))
  try {
    for (const mime of formats) transfer.setData(mime, payload.content[mime]!)
  } catch {
    try {
      for (const mime of formats) {
        const value = existing.get(mime)
        if (value === undefined) transfer.clearData(mime)
        else transfer.setData(mime, value)
      }
    } catch {
      // The uncancelled native copy remains authoritative if platform transfer rollback is unavailable.
    }
    return failure('IO', ['event'])
  }
  event.preventDefault()
  return success({ written: true as const, losses })
}
