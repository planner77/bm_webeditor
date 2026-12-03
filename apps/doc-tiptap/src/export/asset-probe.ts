// Issue #20 DOC-A candidate. Preliminary byte-level gate only; not a browser decode or storage approval.
export const assetLimits = Object.freeze({ png: 5 * 1024 * 1024, text: 1024 * 1024, dimension: 4096 })
export type AssetProbe = { ok: true; kind: 'png' | 'text'; bytes: number; width?: number; height?: number } |
  { ok: false; code: 'NAME' | 'TYPE' | 'LIMIT' | 'CONTENT' }

export function probeLocalAsset(name: string, mime: string, bytes: Uint8Array): AssetProbe {
  // Keep Unicode names for display only, never for paths, URL construction or DOM markup.
  if (name.length === 0 || name.length > 128 || name !== name.trim() || /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069/\\<>:"|?*]/u.test(name) ||
      name.startsWith('.') || name.endsWith('.') || /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)) return { ok: false, code: 'NAME' }
  const kind = mime === 'image/png' && /\.png$/i.test(name) ? 'png' :
    mime === 'text/plain' && /\.txt$/i.test(name) ? 'text' : null
  if (!kind) return { ok: false, code: 'TYPE' }
  if (!bytes.byteLength || bytes.byteLength > assetLimits[kind]) return { ok: false, code: 'LIMIT' }
  if (kind === 'text') {
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
      if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u.test(text)) return { ok: false, code: 'CONTENT' }
      return { ok: true, kind, bytes: bytes.byteLength }
    } catch { return { ok: false, code: 'CONTENT' } }
  }
  // Check signature and IHDR, bound dimensions before a later real browser image decode.
  // Do not treat signature/IHDR alone as valid PNG or allow a URL based on this result.
  const signature = [137, 80, 78, 71, 13, 10, 26, 10]
  if (bytes.length < 33 || signature.some((value, index) => bytes[index] !== value)) return { ok: false, code: 'CONTENT' }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (view.getUint32(8) !== 13 || view.getUint32(12) !== 0x49484452) return { ok: false, code: 'CONTENT' }
  const width = view.getUint32(16), height = view.getUint32(20)
  if (!width || !height || width > assetLimits.dimension || height > assetLimits.dimension) return { ok: false, code: 'LIMIT' }
  return { ok: true, kind, bytes: bytes.byteLength, width, height }
}
