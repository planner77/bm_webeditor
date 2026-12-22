import {fields,valid,requestKey,positive,requireThat,digest} from './protocol.mjs'
import {encode} from './content.mjs'

export const additions=[
  "CREATE TABLE rich_grants(id INTEGER PRIMARY KEY REFERENCES links(id) ON DELETE CASCADE, rev INTEGER NOT NULL, hash TEXT NOT NULL)",
  "CREATE TABLE manifests(id INTEGER NOT NULL, rev INTEGER NOT NULL, assets TEXT NOT NULL, checksum TEXT NOT NULL, PRIMARY KEY(id,rev), FOREIGN KEY(id,rev) REFERENCES versions(id,rev))",
  "CREATE TABLE drafts(owner_scope TEXT NOT NULL, draft_key TEXT NOT NULL, session TEXT NOT NULL, base_rev INTEGER NOT NULL, seq INTEGER NOT NULL, payload TEXT, updated INTEGER NOT NULL, checksum TEXT NOT NULL, PRIMARY KEY(owner_scope,draft_key,session))"
]
export const extended=db=>!!db.prepare("SELECT 1 FROM sqlite_schema WHERE name='drafts'").get()
export function enable(db){
  if(!extended(db))db.exec(additions.join(';'))
}
export function assetsFor(db,id,rev){
  if(!extended(db))return
  const row=db.prepare('SELECT *,CAST(assets AS BLOB) raw FROM manifests WHERE id=? AND rev=?').get(id,rev)
  if(row){
    requireThat(digest(row.raw)===row.checksum&&Buffer.from(row.assets).equals(row.raw),503)
    return JSON.parse(row.assets)
  }
}
const stale='초안이 변경되었습니다. 목록을 새로 확인하세요.'
const key=t=>[t.draftKey,t.session]
function ticket(t){
  fields(t,['draftKey','session','seq'])
  requireThat(requestKey(t.draftKey)&&requestKey(t.session)&&positive(t.seq))
}
function payload(d){
  fields(d,['title','tags','parent','content','assets','convert'])
  requireThat(valid(d.title,180)&&valid(d.tags,500)&&(d.parent===null||positive(d.parent)))
  if('convert' in d)requireThat(d.convert===true&&d.content?.kind==='rich')
  encode(d.content,true,d.assets)
}
function checksum(t,base,value){
  return digest(JSON.stringify([...key(t),t.seq,base,value]))
}
function put(db,t,base,value){
  db.prepare("INSERT OR REPLACE INTO drafts VALUES('solo',?,?,?,?,?,?,?)")
    .run(...key(t),base,t.seq,value,Date.now(),checksum(t,base,value))
}
const select="SELECT draft_key AS draftKey,session,seq,base_rev AS baseRev,payload,updated,checksum FROM drafts WHERE owner_scope='solo'"
function lookup(db,t){
  ticket(t)
  return db.prepare(select+' AND draft_key=? AND session=?').get(...key(t))
}
// Keep a sequence watermark even after a delete so delayed writes cannot revive a draft.
export function settle(db,t,id,base){
  enable(db)
  const old=lookup(db,t)
  requireThat(id?t.draftKey==='doc_'+id:t.draftKey.startsWith('new_'),409,stale)
  if(!old||old.seq<=t.seq){
    requireThat(!old||old.payload!==null||old.seq<t.seq,409,stale)
    put(db,t,base,null)
  }
}
export function draftOperation(db,op,{ticket:t,baseRev,change,session},verify){
  if(op==='drafts')return extended(db)?db.prepare(select+' AND payload IS NOT NULL ORDER BY updated DESC').all()
    .map(({payload,checksum,...row})=>({...row,change:JSON.parse(payload)})):[]
  enable(db)
  const old=lookup(db,t)
  if(op==='discard'||op==='claim'){
    requireThat(old?.payload&&old.seq===t.seq,409,stale)
    if(op==='claim'){
      // Never share a live sequence counter between the resuming tab and a former writer.
      const next={...t,session}
      requireThat(!lookup(db,next),409,stale)
      put(db,next,old.baseRev,old.payload)
    }
    put(db,t,old.baseRev,null)
  }else{
    const id=Number(t.draftKey.slice(4))
    if(t.draftKey.startsWith('new_'))requireThat(baseRev===0)
    else requireThat(positive(id)&&t.draftKey==='doc_'+id&&positive(baseRev)&&
      db.prepare('SELECT 1 FROM books WHERE id=? AND rev=? AND trashed=0').get(id,baseRev),409,stale)
    payload(change)
    if(baseRev){
      const current=db.prepare('SELECT schema_version FROM version_content WHERE id=? AND rev=?').get(id,baseRev)
      requireThat(current?.schema_version!==2||change.content.document?.schemaVersion===2,409,stale)
    }
    const value=JSON.stringify(change)
    if(old?.seq===t.seq&&old.payload===value&&old.baseRev===baseRev)return {seq:t.seq}
    requireThat(!old||old.seq<t.seq,409,stale)
    verify(change.assets)
    put(db,t,baseRev,value)
  }
  return {seq:t.seq}
}
export function validateExtensions(db){
  requireThat(!db.prepare("SELECT 1 FROM rich_grants g JOIN links l USING(id) JOIN version_content c ON c.id=l.id AND c.rev=l.rev WHERE c.kind!='rich' OR g.hash!=l.hash OR g.rev!=l.rev OR c.schema_version NOT IN (1,2)").get())
  requireThat(!db.prepare("SELECT 1 FROM manifests JOIN version_content USING(id,rev) WHERE kind!='rich' OR schema_version NOT IN (1,2)").get())
  requireThat(!db.prepare("SELECT 1 FROM drafts WHERE owner_scope!='solo'").get())
  for(const {draftKey,session,seq,baseRev,payload:value,updated,checksum:hash} of db.prepare(select).iterate()){
    const t={draftKey,session,seq}
    ticket(t)
    requireThat(positive(updated)&&(positive(baseRev)||baseRev===0)&&hash===checksum(t,baseRev,value))
    if(value!==null)payload(JSON.parse(value))
  }
}
