import { Node as ExtensionNode } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import { assetLimits, probeLocalAsset } from './asset-probe'
import { digestBytes, downloadFile } from './document-formats'

type AssetMime = 'image/png' | 'text/plain'
export type AssetRef = { id: string; digest: string; mime: AssetMime; bytes: number; name: string }
export type StoredAsset = { ref: AssetRef; blob: Blob }
export const assetQuota = { bytes: 16 * 1024 * 1024, count: 32 }
const idPattern = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/
const digestPattern = /^[\da-f]{64}$/
const limit = (mime: AssetMime) => mime === 'image/png' ? assetLimits.png : assetLimits.text

export function assetReference(value: unknown): AssetRef {
  if (!value || typeof value !== 'object') throw new Error('ASSET_REFERENCE')
  const ref = value as AssetRef
  if (Object.keys(ref).length !== 5 || typeof ref.id !== 'string' || !idPattern.test(ref.id) ||
      typeof ref.digest !== 'string' || !digestPattern.test(ref.digest) ||
      ref.mime !== 'image/png' && ref.mime !== 'text/plain' ||
      !Number.isSafeInteger(ref.bytes) || ref.bytes < 1 || ref.bytes > limit(ref.mime) ||
      typeof ref.name !== 'string' || ref.name.length < 1 || ref.name.length > 128) throw new Error('ASSET_REFERENCE')
  return ref
}

export function sameAsset(a: AssetRef, b: AssetRef) {
  return a.id === b.id && a.digest === b.digest && a.mime === b.mime && a.bytes === b.bytes && a.name === b.name
}

export function assetReferences(doc: Node) {
  const refs = new Map<string, AssetRef>()
  doc.descendants(node => {
    if (node.type.name !== 'localAsset') return
    const ref = assetReference(node.attrs.reference)
    const previous = refs.get(ref.id)
    if (previous && !sameAsset(previous, ref)) throw new Error('ASSET_REFERENCE')
    refs.set(ref.id, ref)
  })
  if (refs.size > assetQuota.count || [...refs.values()].reduce((total, ref) => total + ref.bytes, 0) > assetQuota.bytes) {
    throw new Error('ASSET_LIMIT')
  }
  return refs
}

async function inspect(name: string, mime: AssetMime, blob: Blob) {
  if (blob.type !== mime || blob.size < 1 || blob.size > limit(mime)) throw new Error('ASSET_LIMIT')
  const bytes = new Uint8Array(await blob.arrayBuffer())
  const probe = probeLocalAsset(name, mime, bytes)
  if (!probe.ok) throw new Error(probe.code)
  if (probe.kind === 'png') {
    if (!completePng(bytes)) throw new Error('ASSET_CONTENT')
    const bitmap = await createImageBitmap(blob)
    try {
      if (bitmap.width !== probe.width || bitmap.height !== probe.height) throw new Error('ASSET_CONTENT')
    } finally { bitmap.close() }
  }
  return digestBytes(bytes)
}

function completePng(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer)
  let data = false
  for (let offset = 8; offset + 12 <= bytes.length;) {
    const length = view.getUint32(offset)
    const type = view.getUint32(offset + 4)
    const end = offset + length + 12
    if (end > bytes.length || type === 0x6163544c) return false // bounded static PNG only
    if (type === 0x49444154) data = true
    if (type === 0x49454e44) return length === 0 && data && end === bytes.length
    offset = end
  }
  return false
}

export async function prepareAsset(file: File, mime: AssetMime): Promise<StoredAsset> {
  const blob = file.slice(0, file.size, file.type)
  const digest = await inspect(file.name, mime, blob)
  return { ref: { id: crypto.randomUUID(), digest, mime, bytes: blob.size, name: file.name }, blob }
}

export async function verifyAsset(value: unknown, expected: AssetRef): Promise<StoredAsset> {
  if (!value || typeof value !== 'object') throw new Error('ASSET_MISSING')
  const record = value as StoredAsset
  const ref = assetReference(record.ref)
  if (!sameAsset(ref, expected) || !(record.blob instanceof Blob) || record.blob.size !== ref.bytes ||
      await inspect(ref.name, ref.mime, record.blob) !== ref.digest) throw new Error('ASSET_MISMATCH')
  return record
}

export function localAssetExtension(get: (reference: AssetRef) => Blob | undefined) {
  return ExtensionNode.create({
    name: 'localAsset',
    group: 'block',
    atom: true,
    addAttributes: () => ({ reference: { default: null, rendered: false } }),
    renderHTML({ node }) {
      const ref = assetReference(node.attrs.reference)
      return ['p', (ref.mime === 'image/png' ? '이미지 파일 필요: ' : '첨부 파일 필요: ') + ref.name]
    },
    addNodeView() {
      return ({ node }) => {
        const dom = document.createElement('div')
        dom.className = 'document-local-asset'
        dom.contentEditable = 'false'
        let url: string | undefined
        const ref = assetReference(node.attrs.reference)
        const blob = get(ref)
        if (!blob) dom.textContent = '로컬 파일을 찾을 수 없습니다. ' + ref.name
        else if (ref.mime === 'image/png') {
          const img = document.createElement('img')
          url = URL.createObjectURL(blob)
          img.src = url
          img.alt = ref.name
          dom.append(img)
        } else {
          const button = document.createElement('button')
          button.type = 'button'
          button.textContent = ref.name + ' 다운로드'
          button.addEventListener('click', () => downloadFile(blob, ref.name))
          dom.append(button)
        }
        return {
          dom,
          stopEvent: event => event.target instanceof HTMLButtonElement,
          destroy: () => { if (url) URL.revokeObjectURL(url) },
        }
      }
    },
  })
}
