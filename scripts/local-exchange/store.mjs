import { createHash, randomUUID } from 'node:crypto'
import { closeSync, lstatSync, mkdirSync, openSync, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync, backup } from 'node:sqlite'

const privateFile = (path, directory = false, optional = false) => {
  const stat = lstatSync(path, { throwIfNoEntry: false })
  if (optional && !stat) return
  if (!stat || (directory ? !stat.isDirectory() : !stat.isFile() || stat.nlink !== 1) ||
      stat.mode & 0o077 || process.getuid && stat.uid !== process.getuid() || realpathSync(path) !== path) throw new Error('PRIVATE_PATH')
}
function exclusiveFile(path) {
  const fd = openSync(path, 'wx', 0o600)
  closeSync(fd)
}
function enforceChanged(result) {
  if (result.changes !== 1) throw new Error('STALE_STORAGE')
}
export function openExchangeStore(root, filename = 'revision.sqlite') {
  if (root !== realpathSync(root) || !/^[a-z0-9-]+\.sqlite$/.test(filename)) throw new Error('PRIVATE_PATH')
  const local = join(root, '.local')
  const dir = join(local, 'exchange')
  for (const path of [local, dir]) {
    try { mkdirSync(path, { mode: 0o700 }) }
    catch (error) { if (error.code !== 'EEXIST') throw error }
    privateFile(path, true)
  }
  const path = join(dir, filename)
  for (const suffix of ['-wal', '-shm', '-journal']) privateFile(path + suffix, false, true)
  let created = false
  try { exclusiveFile(path); created = true }
  catch (error) { if (error.code !== 'EEXIST') throw error }
  privateFile(path)
  const db = new DatabaseSync(path, { timeout: 600 })
  function transaction(work) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = work()
      db.exec('COMMIT')
      return result
    } catch (error) {
      if (db.isTransaction) db.exec('ROLLBACK')
      throw error
    }
  }
  try {
    db.exec('PRAGMA trusted_schema=OFF; PRAGMA synchronous=FULL')
    transaction(() => {
      const { user_version: version } = db.prepare('PRAGMA user_version').get()
      if (version === 0 && created) {
        db.exec(`
          CREATE TABLE records(key TEXT PRIMARY KEY, bytes TEXT NOT NULL, expires INTEGER) STRICT;
          CREATE INDEX plan_expiration ON records(expires) WHERE expires IS NOT NULL;
          PRAGMA user_version=1;
        `)
      } else if (version !== 1) throw new Error('VERSION')
      if (db.prepare('PRAGMA quick_check(1)').get().quick_check !== 'ok') throw new Error('INTEGRITY')
    })
    const { page_size: pageSize } = db.prepare('PRAGMA page_size').get()
    db.exec('PRAGMA max_page_count=' + Math.floor(512 * 1024 * 1024 / pageSize))
    db.exec('PRAGMA journal_mode=DELETE')
    const get = db.prepare('SELECT bytes FROM records WHERE key=?')
    const insert = db.prepare('INSERT INTO records(key,bytes,expires) VALUES(?,?,?)')
    const replace = db.prepare('UPDATE records SET bytes=? WHERE key=?')
    const remove = db.prepare('DELETE FROM records WHERE key=?')
    const prune = db.prepare('DELETE FROM records WHERE expires <= ?')
    const count = db.prepare('SELECT count(*) AS total FROM records WHERE expires IS NOT NULL')
    function size(bytes) {
      if (Buffer.byteLength(bytes) > 32 * 1024 * 1024) throw Object.assign(new Error('LIMIT'), { code: 'LIMIT' })
      return bytes
    }
    function writable() {
      if (!db.isTransaction) throw new Error('TRANSACTION_REQUIRED')
    }
    return {
      read: key => get.get(key)?.bytes,
      insert: (key, bytes) => { writable(); insert.run(key, size(bytes), null) },
      replace: (key, bytes) => { writable(); enforceChanged(replace.run(size(bytes), key)) },
      remove: key => { writable(); enforceChanged(remove.run(key)) },
      planCount: now => { writable(); prune.run(now); return count.get().total },
      insertPlan: (key, bytes, expires) => { writable(); insert.run(key, size(bytes), expires) },
      transaction,
      digest: bytes => createHash('sha256').update(bytes).digest('hex'),
      newId: randomUUID,
      async backupTo(name) {
        if (!/^backup-[a-z0-9-]+\.sqlite$/.test(name)) throw new Error('PRIVATE_PATH')
        const destination = join(dir, name)
        exclusiveFile(destination)
        await backup(db, destination)
        privateFile(destination)
      },
      close: () => db.close(),
    }
  } catch (error) {
    db.close()
    throw error
  }
}
