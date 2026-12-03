import { describe, expect, it } from 'vitest'
import { assetLimits, probeLocalAsset } from '../../apps/doc-tiptap/src/export/asset-probe'

const text = (value: string) => new TextEncoder().encode(value)
function pngHeader(width = 16, height = 16) {
  const bytes = new Uint8Array(33)
  bytes.set([137, 80, 78, 71, 13, 10, 26, 10])
  const view = new DataView(bytes.buffer)
  view.setUint32(8, 13); view.setUint32(12, 0x49484452)
  view.setUint32(16, width); view.setUint32(20, height)
  return bytes
}

describe('I20-V07 preliminary local asset probe (not actual browser decode)', () => {
  it('accepts bounded UTF-8 text and reports PNG dimensions only', () => {
    expect(probeLocalAsset('합성.txt', 'text/plain', text('한국어, tiếng Việt\n'))).toMatchObject({ ok: true, kind: 'text' })
    expect(probeLocalAsset('image.png', 'image/png', pngHeader())).toMatchObject({ ok: true, kind: 'png', width: 16, height: 16 })
  })
  it('rejects active or mismatched file types and dangerous names', () => {
    for (const [name, mime] of [['a.svg', 'image/svg+xml'], ['a.html', 'text/html'], ['a.png', 'text/plain'], ['a.txt', 'application/octet-stream']]) {
      expect(probeLocalAsset(name, mime, text('x'))).toEqual({ ok: false, code: 'TYPE' })
    }
    for (const name of ['../a.txt', 'a/b.txt', 'a\\b.txt', 'a\u202etxt.txt', 'CON.txt', '<a>.txt']) {
      expect(probeLocalAsset(name, 'text/plain', text('x'))).toEqual({ ok: false, code: 'NAME' })
    }
  })
  it('rejects zero/oversize, invalid UTF-8 and binary-like text', () => {
    for (const bytes of [new Uint8Array(), new Uint8Array(assetLimits.text + 1)]) {
      expect(probeLocalAsset('a.txt', 'text/plain', bytes)).toEqual({ ok: false, code: 'LIMIT' })
    }
    for (const bytes of [new Uint8Array([0xff]), text('a\u0000b')]) {
      expect(probeLocalAsset('a.txt', 'text/plain', bytes)).toEqual({ ok: false, code: 'CONTENT' })
    }
  })
  it('rejects fake or truncated PNG headers and oversized dimensions', () => {
    for (const bytes of [text('<svg/>'), pngHeader().slice(0, 20)]) {
      expect(probeLocalAsset('a.png', 'image/png', bytes)).toEqual({ ok: false, code: 'CONTENT' })
    }
    for (const bytes of [pngHeader(0), pngHeader(4097), pngHeader(16, 4097)]) {
      expect(probeLocalAsset('a.png', 'image/png', bytes)).toEqual({ ok: false, code: 'LIMIT' })
    }
  })
})
