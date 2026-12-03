import { canonicalJson, failure, success, validateSnapshot } from '@bm/contracts'
import type { Json, SnapshotScope } from '@bm/contracts'
import type { Node, Schema } from '@tiptap/pm/model'
import { blocked, draftKey, snapshotOf, validNativeNode } from '../draft'
import type { Draft } from '../draft'
import { assetQuota, assetReference, assetReferences, sameAsset, verifyAsset } from '../export/local-asset'
import type { AssetRef, StoredAsset } from '../export/local-asset'
import { validExtendedNode } from './table'

const namespaceKey = 'bm-draft:extended:tab:v1'
const store = 'drafts'
const assetStore = 'assets'
const limit = 32 * 1024 * 1024
const revisionPattern = /^r[1-9]\d{0,8}$/
const uuid = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/

function withinLimit(raw: string) {
  return raw.length <= limit && new TextEncoder().encode(raw).byteLength <= limit
}
export function decodeExtendedDraft(input: unknown, scope: SnapshotScope, schema: Schema) {
  if (scope.mode !== 'EXTENDED') return failure('INVALID')
  const envelope = validateSnapshot(input, scope)
  if (!envelope.ok) return envelope
  const snapshot = envelope.value
  if (!revisionPattern.test(snapshot.revision)) return failure('INVALID')
  if (!withinLimit(JSON.stringify(snapshot))) return failure('LIMIT')
  try {
    const content = schema.nodeFromJSON(snapshot.content)
    content.check()
    assetReferences(content)
    if (content.type !== schema.topNodeType || !validNativeNode(content) || !validExtendedNode(content) ||
        canonicalJson(snapshot.content) !== canonicalJson(content.toJSON() as Json)) return failure('INVALID')
    return success({ content, revision: Number(snapshot.revision.slice(1)) })
  } catch { return failure('INVALID') }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('bm-doc-a-extended-v1', 2)
    let denied = false
    request.onblocked = () => { denied = true; reject(new Error('Draft database unavailable')) }
    request.onerror = () => reject(request.error)
    request.onupgradeneeded = event => {
      if (event.oldVersion < 1) request.result.createObjectStore(store)
      request.result.createObjectStore(assetStore)
    }
    request.onsuccess = () => {
      const db = request.result
      if (denied) { db.close(); return }
      db.onversionchange = () => db.close()
      resolve(db)
    }
  })
}

type RecordValue = { revision: number; raw: string }
function validRecord(data: unknown): data is RecordValue {
  if (!data || typeof data !== 'object') return false
  const record = data as RecordValue
  return Object.keys(record).length === 2 && Number.isSafeInteger(record.revision) &&
    record.revision > 0 && typeof record.raw === 'string' && withinLimit(record.raw)
}

function access(db: IDBDatabase, key: string,
  change?: (current: unknown, object: IDBObjectStore, assets: IDBObjectStore) => void): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([store, assetStore], change ? 'readwrite' : 'readonly', { durability: 'strict' })
    const object = transaction.objectStore(store)
    const request = object.get(key)
    let current: unknown
    let cause: unknown
    request.onsuccess = () => {
      current = request.result
      try { change?.(current, object, transaction.objectStore(assetStore)) }
      catch (error) { cause = error; transaction.abort() }
    }
    transaction.oncomplete = () => resolve(current)
    transaction.onabort = () => reject(cause ?? transaction.error ?? new Error('Draft transaction aborted'))
  })
}

function assetRange(key: string) {
  return IDBKeyRange.bound([key, ''], [key, '\uffff'])
}

function assetsAccess<T>(
  db: IDBDatabase, mode: IDBTransactionMode, action: (store: IDBObjectStore, set: (value: T) => void) => void,
) {
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(assetStore, mode, { durability: 'strict' })
    let value: T
    transaction.oncomplete = () => resolve(value)
    transaction.onabort = () => reject(transaction.error ?? new Error('Asset transaction aborted'))
    try { action(transaction.objectStore(assetStore), result => { value = result }) }
    catch (error) { transaction.abort(); reject(error) }
  })
}

async function lease(id: string) {
  return new Promise<(() => void) | null>((resolve, reject) => {
    void navigator.locks.request(namespaceKey + ':' + id, { ifAvailable: true }, lock => {
      if (!lock) { resolve(null); return }
      return new Promise<void>(release => resolve(release))
    }).catch(reject)
  })
}

export class ExtendedDraft {
  #database?: IDBDatabase
  #release?: () => void
  #key?: string
  #current: unknown
  #closed = false
  #verified = new Map<string, StoredAsset>()
  #tail: Promise<unknown> = Promise.resolve()

  async read(scope: SnapshotScope, schema: Schema): Promise<Draft> {
    try {
      let id = sessionStorage.getItem(namespaceKey)
      if (!id || !uuid.test(id)) id = crypto.randomUUID()
      let release = await lease(id)
      if (!release) {
        id = crypto.randomUUID()
        release = await lease(id)
      }
      if (!release) return blocked()
      if (this.#closed) { release(); return blocked() }
      this.#release = release
      sessionStorage.setItem(namespaceKey, id)
      const db = await openDatabase()
      if (this.#closed) { db.close(); return blocked() }
      this.#database = db
      this.#key = id + ':' + draftKey(scope)
      this.#current = await access(db, this.#key)
      if (this.#current === undefined) return { kind: 'fresh' }
      if (!validRecord(this.#current)) return blocked()
      const decoded = decodeExtendedDraft(JSON.parse(this.#current.raw), scope, schema)
      if (!decoded.ok || decoded.value.revision !== this.#current.revision) return blocked()
      await this.checkAssets(decoded.value.content)
      return { kind: 'restored', ...decoded.value }
    } catch { return blocked() }
  }

  #enqueue(change: (db: IDBDatabase, key: string) => Promise<void>) {
    const next = this.#tail.then(async () => {
      if (this.#closed || !this.#database || !this.#key) throw new Error('Draft unavailable')
      await change(this.#database, this.#key)
    })
    this.#tail = next.catch(() => {})
    return next
  }

  getAsset(ref: AssetRef) {
    const asset = this.#verified.get(ref.id)
    return asset && sameAsset(ref, asset.ref) ? asset.blob : undefined
  }

  async checkAssets(content: Node) {
    const refs = assetReferences(content)
    if (!refs.size) return
    const db = this.#database
    const key = this.#key
    if (this.#closed || !db || !key) throw new Error('Draft unavailable')
    for (const ref of refs.values()) {
      if (this.getAsset(ref)) continue
      const record = await assetsAccess<unknown>(db, 'readonly', (object, set) => {
        const request = object.get([key, ref.id])
        request.onsuccess = () => set(request.result)
      })
      const verified = await verifyAsset(record, ref)
      if (this.#closed) throw new Error('Draft unavailable')
      this.#verified.set(ref.id, verified)
    }
  }

  stageAsset(asset: StoredAsset) {
    return this.#enqueue(async (db, key) => {
      await assetsAccess<void>(db, 'readwrite', object => {
        const request = object.getAll(assetRange(key), assetQuota.count)
        request.onsuccess = () => {
          try {
            const refs = request.result.map(record => assetReference(record.ref))
            const total = refs.reduce((sum, ref) => sum + ref.bytes, asset.ref.bytes)
            if (refs.length >= assetQuota.count || total > assetQuota.bytes) throw new Error('ASSET_LIMIT')
            object.add(asset, [key, asset.ref.id])
          } catch { object.transaction.abort() }
        }
      })
      if (this.#closed) throw new Error('Draft unavailable')
      this.#verified.set(asset.ref.id, asset)
    })
  }

  discardStagedAsset(ref: AssetRef) {
    return this.#enqueue(async (db, key) => {
      await assetsAccess<void>(db, 'readwrite', object => { object.delete([key, ref.id]) })
      this.#verified.delete(ref.id)
    })
  }

  save(scope: SnapshotScope, content: Node, revision: number) {
    return this.#enqueue(async (db, key) => {
      const snapshot = snapshotOf(scope, content, revision)
      const raw = JSON.stringify(snapshot)
      if (!withinLimit(raw) || !revisionPattern.test(snapshot.revision) ||
          !validNativeNode(content) || !validExtendedNode(content)) throw new Error('Invalid draft')
      const previous = this.#current
      const refs = assetReferences(content)
      await access(db, key, (current, object, assets) => {
        if (previous === undefined ? current !== undefined :
          !validRecord(current) || !validRecord(previous) || previous.revision !== current.revision ||
          previous.raw !== current.raw || revision < current.revision ||
          revision === current.revision && current.raw !== raw) throw new Error('Stale draft revision')
        for (const ref of refs.values()) {
          if (!this.getAsset(ref)) throw new Error('Unverified asset reference')
          const read = assets.get([key, ref.id])
          read.onsuccess = () => {
            const asset: StoredAsset | undefined = read.result
            try {
              if (!asset || !sameAsset(ref, assetReference(asset.ref)) ||
                  !(asset.blob instanceof Blob) || asset.blob.size !== ref.bytes ||
                  asset.blob.type !== ref.mime) assets.transaction.abort()
            } catch { assets.transaction.abort() }
          }
        }
        if (!validRecord(current) || current.raw !== raw) object.put({ revision, raw }, key)
      })
      this.#current = { revision, raw }
    })
  }

  reset() {
    return this.#enqueue(async (db, key) => {
      await access(db, key, (current, object, assets) => {
        // Reset may explicitly remove a corrupt record, but must not erase a newer one.
        if (JSON.stringify(current) !== JSON.stringify(this.#current)) throw new Error('Stale draft revision')
        object.delete(key)
        assets.delete(assetRange(key))
      })
      this.#current = undefined
      this.#verified.clear()
    })
  }

  close() {
    this.#closed = true
    this.#verified.clear()
    // IndexedDB orders a new read behind any pending write when a page releases its lease.
    this.#database?.close()
    this.#release?.()
  }
}
