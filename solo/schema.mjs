import {pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {openSync,closeSync,lstatSync,readSync} from 'node:fs'
import {extended,additions,validateExtensions,assetsFor} from './extensions.mjs'
import {encode,supported} from './content.mjs'
import {digest,positive,requestKey,valid} from './protocol.mjs'

const ddl=`CREATE TABLE books(
      id INTEGER PRIMARY KEY, parent INTEGER REFERENCES books, rev INTEGER NOT NULL,
      trashed INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE versions(
      id INTEGER REFERENCES books, rev INTEGER, title TEXT NOT NULL, body TEXT NOT NULL,
      tags TEXT NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY(id,rev));
    CREATE TABLE links(
      id INTEGER PRIMARY KEY, rev INTEGER, hash TEXT UNIQUE NOT NULL, expires INTEGER NOT NULL,
      FOREIGN KEY(id,rev) REFERENCES versions(id,rev));
CREATE TABLE version_content (
  id INTEGER NOT NULL,
  rev INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('markdown','rich')),
  schema_version INTEGER,
  payload TEXT,
  body_sha256 TEXT NOT NULL CHECK(length(body_sha256)=64),
  payload_sha256 TEXT,
  projection_version TEXT,
  PRIMARY KEY(id,rev),
  FOREIGN KEY(id,rev) REFERENCES versions(id,rev),
  CHECK (
    (kind='markdown' AND schema_version IS NULL AND payload IS NULL
     AND payload_sha256 IS NULL AND projection_version IS NULL)
    OR
    (kind='rich' AND schema_version IS NOT NULL AND schema_version>=1
     AND payload IS NOT NULL AND payload_sha256 IS NOT NULL
     AND length(payload_sha256)=64 AND projection_version IS NOT NULL)
  )
);
CREATE TABLE migration_state (
  name TEXT PRIMARY KEY NOT NULL,
  source_manifest TEXT NOT NULL,
  tool_version TEXT NOT NULL,
  last_id INTEGER,
  last_rev INTEGER,
  phase TEXT NOT NULL CHECK(phase IN ('copying','verified','active'))
);
CREATE TABLE receipts (
  owner_scope TEXT NOT NULL,
  request_id TEXT NOT NULL,
  input_hash TEXT NOT NULL CHECK(length(input_hash)=64),
  id INTEGER NOT NULL,
  rev INTEGER NOT NULL,
  receipt_sha256 TEXT NOT NULL CHECK(length(receipt_sha256)=64),
  PRIMARY KEY(owner_scope,request_id),
  FOREIGN KEY(id,rev) REFERENCES versions(id,rev)
);
`
export const receiptHash=(requestId,inputHash,id,rev)=>digest(JSON.stringify(['solo',requestId,inputHash,id,rev]))
export const tables=Object.freeze(ddl.trim().split(';').filter(Boolean).map(s=>s.trim()))
const hex=s=>typeof s==='string' && /^[a-f0-9]{64}$/.test(s)
function intact(ok){
  if(!ok)throw Error('저장소 무결성 오류')
}

// Never let sqlite create or initialize a pre-existing file, even an empty one.
export function connect(path,readOnly=false){
  if(readOnly){
    // A rehearsal may only read a stopped, clean, existing database.
    const info=lstatSync(path)
    intact(info.isFile()&&info.nlink===1)
    for(const suffix of ['-wal','-shm','-journal'])
      intact(!lstatSync(path+suffix,{throwIfNoEntry:false}))
    const header=Buffer.alloc(20)
    const fd=openSync(path,'r')
    try{
      intact(readSync(fd,header)===20&&header.subarray(0,16).equals(Buffer.from('SQLite format 3\0'))&&
        header[18]===1&&header[19]===1)
    }finally{closeSync(fd)}
    const db=new DatabaseSync(path,{readOnly:true})
    try{
      db.exec('PRAGMA query_only=ON; PRAGMA foreign_keys=ON')
      intact(db.prepare('PRAGMA query_only').get().query_only===1)
      return db
    }catch(e){db.close();throw e}
  }
  let fresh=path===':memory:'
  if(!fresh){
    try{
      closeSync(openSync(path,'wx',0o600))
      fresh=true
    }catch(e){
      if(e.code!=='EEXIST')throw e
      // Only inspect the fixed generation marker. Do not recover v0 journals or
      // require recovery on a read-only handle. All actual reads use normal locks.
      const probe=new DatabaseSync(pathToFileURL(path).href+'?immutable=1',{readOnly:true})
      try{intact(probe.prepare('PRAGMA user_version').get().user_version===1)}
      finally{probe.close()}
    }
  }
  const db=new DatabaseSync(path)
  try{
    db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000')
    if(fresh)db.exec(`BEGIN IMMEDIATE;
      ${ddl}
      PRAGMA user_version=1;
      INSERT INTO migration_state VALUES('solo','fresh','1',NULL,NULL,'active');
      COMMIT;`)
    return db
  }catch(e){db.close();throw e}
}

const select=`SELECT v.*,c.kind,c.schema_version,c.payload,c.body_sha256,c.payload_sha256,c.projection_version,
  CAST(body AS BLOB) raw_body,CAST(payload AS BLOB) raw_payload,
  CAST(title AS BLOB) raw_title,CAST(tags AS BLOB) raw_tags
  FROM versions v LEFT JOIN version_content c USING(id,rev)`

function bytes(s,raw){
  return typeof s==='string' && raw instanceof Uint8Array && Buffer.from(s).equals(raw)
}
function verify(db,row){
  row.assets=assetsFor(db,row.id,row.rev)
  intact(positive(row.id)&&positive(row.rev)&&Number.isSafeInteger(row.updated))
  intact(bytes(row.title,row.raw_title)&&bytes(row.tags,row.raw_tags)&&valid(row.title,180)&&row.title.trim()&&valid(row.tags,500))
  intact(bytes(row.body,row.raw_body)&&valid(row.body,500000)&&digest(row.raw_body)===row.body_sha256)
  if(row.kind==='markdown'){
    intact([row.payload,row.payload_sha256,row.projection_version,row.schema_version].every(x=>x===null))
  }else{
    intact(row.kind==='rich'&&positive(row.schema_version)&&bytes(row.payload,row.raw_payload)&&
      row.raw_payload.length<=3200000&&digest(row.raw_payload)===row.payload_sha256)
    const document=JSON.parse(row.payload)
    intact(document.format==='bm.document'&&document.schemaVersion===row.schema_version)
    if(supported(row)){
      const expected=encode({kind:'rich',document},true,row.assets)
      intact(expected.payload===row.payload && expected.body===row.body &&
        row.projection_version===expected.projection_version)
    }
  }
}

export function version(db,id,rev){
  const row=db.prepare(select+' WHERE v.id=? AND v.rev=?').get(id,rev)
  if(row)verify(db,row)
  return row
}

// Caller owns a consistent snapshot. Validate outside the normal write path on
// startup, on external change, and on both sides of an online backup.
export function validateDatabase(db){
  validateGeneration(db,'active')
}

export function validateStage(db,phase){
  intact(phase==='copying'||phase==='verified')
  validateGeneration(db,phase)
}

function validateGeneration(db,phase){
  intact(db.prepare('PRAGMA encoding').get().encoding==='UTF-8')
  intact(db.prepare('PRAGMA user_version').get().user_version===1)
  const schema=db.prepare("SELECT sql FROM sqlite_schema WHERE sql IS NOT NULL").all()
  const extra=phase==='active'&&extended(db)
  const expected=extra?tables.concat(additions):tables
  intact(schema.length===expected.length && expected.every(sql=>schema.some(r=>r.sql===sql)))
  const state=db.prepare('SELECT * FROM migration_state').all()
  intact(state.length===1&&state[0].name==='solo'&&state[0].phase===phase)
  intact(db.prepare('PRAGMA integrity_check').get().integrity_check==='ok' &&
    !db.prepare('PRAGMA foreign_key_check').get())
  if(extra)validateExtensions(db)
  const books=new Map()
  for(const b of db.prepare('SELECT * FROM books').iterate()){
    intact(positive(b.id)&&positive(b.rev)&&[0,1].includes(b.trashed)&&(!b.trashed||b.parent===null))
    books.set(b.id,b)
  }
  const checked=new Set()
  for(const b of books.values()){
    const seen=new Set()
    let id=b.id
    while(id!==null&&!checked.has(id)){
      intact(!seen.has(id))
      seen.add(id)
      id=books.get(id).parent
      intact(id===null||books.get(id)?.trashed===0)
    }
    for(const key of seen)checked.add(key)
  }
  for(const row of db.prepare(select).iterate()){
    verify(db,row)
    const b=books.get(row.id)
    intact(row.rev<=b.rev)
    if(row.rev===b.rev)b.current=true
  }
  for(const b of books.values())intact(b.current)
  for(const link of db.prepare('SELECT * FROM links JOIN version_content USING(id,rev)').iterate()){
    intact(hex(link.hash)&&Number.isSafeInteger(link.expires)&&!books.get(link.id).trashed&&
      (link.kind==='markdown'||extra&&db.prepare('SELECT 1 FROM rich_grants WHERE id=?').get(link.id)))
  }
  intact(!db.prepare('SELECT 1 FROM links WHERE rev IS NULL').get())
  for(const r of db.prepare('SELECT * FROM receipts').iterate()){
    intact(receiptHash(r.request_id,r.input_hash,r.id,r.rev)===r.receipt_sha256)
    intact(r.owner_scope==='solo'&&requestKey(r.request_id)&&hex(r.input_hash))
  }
}
