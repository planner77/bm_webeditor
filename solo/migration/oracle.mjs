// Independent of the Python copier and its logical digest. Compare both streams,
// including SQLite storage class and the actual TEXT bytes before JS decoding.
import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {readFileSync} from 'node:fs'
import {extended,additions} from '../extensions.mjs'
import {tables,validateDatabase,validateStage} from '../schema.mjs'
import {positive,valid} from '../protocol.mjs'
import {readMarkdown} from '../dist/codec.mjs'

const columns={
  books:['id','parent','rev','trashed'],
  versions:['id','rev','title','body','tags','updated'],
  links:['id','rev','hash','expires']
}
function check(ok,reason='MISMATCH'){
  if(!ok)throw Error(reason)
}
function open(path){
  const db=new DatabaseSync(path,{readOnly:true})
  db.exec('PRAGMA trusted_schema=OFF; BEGIN')
  return db
}
function shape(db,generation,extra=false){
  const reference=new DatabaseSync(':memory:')
  try{
    reference.exec(tables.slice(0,generation?6:3).join(';'))
    if(extra)reference.exec(additions.join(';'))
    const rows=(db,sql)=>db.prepare(sql).all()
    const schema='SELECT type,name,tbl_name,CAST(sql AS BLOB) sql FROM sqlite_schema ORDER BY name'
    check(isDeepStrictEqual(rows(db,schema),rows(reference,schema)),'SCHEMA')
    for(const {name,type} of rows(reference,schema)){
      for(const pragma of type==='table'?['table_xinfo','index_list','foreign_key_list']:['index_xinfo']){
        const sql='PRAGMA '+pragma+'('+name+')'
        check(isDeepStrictEqual(rows(db,sql),rows(reference,sql)),'SCHEMA')
      }
    }
    check(db.prepare('PRAGMA user_version').get().user_version===generation,'GENERATION')
    check(db.prepare('PRAGMA encoding').get().encoding==='UTF-8','ENCODING')
    check(db.prepare('PRAGMA integrity_check').get().integrity_check==='ok'&&
      !db.prepare('PRAGMA foreign_key_check').get(),'INTEGRITY')
  }finally{reference.close()}
}
function* stream(db,table){
  const names=columns[table]
  const select=names.flatMap(n=>[n,'typeof('+n+') AS t_'+n,'CAST('+n+' AS BLOB) AS b_'+n])
  const key=table==='versions'?'id,rev':'id'
  for(const row of db.prepare('SELECT '+select+' FROM '+table+' ORDER BY '+key).iterate()){
    for(const n of names){
      if(n==='parent'&&row[n]===null)continue
      if(['title','body','tags','hash'].includes(n)){
        check(row['t_'+n]==='text'&&Buffer.from(row[n]).equals(row['b_'+n]),'TEXT')
      }else check(row['t_'+n]==='integer'&&Number.isSafeInteger(row[n]),'INTEGER')
    }
    yield row
  }
}
function compare(source,copy,{phase,manifest,tool,at,classify}){
  shape(source,0)
  if(copy)shape(copy,phase?1:0)
  const stats={books:0,versions:0,links:0,trash:0,expired:0,maxBytes:0,reasons:{}}
  const books=new Map()
  let last=[null,null]
  for(const table of Object.keys(columns)){
    const other=copy&&stream(copy,table)
    for(const row of stream(source,table)){
      if(other)check(isDeepStrictEqual(row,other.next().value),'DIFF_'+table.toUpperCase())
      stats[table]++
      const {id,parent,rev,trashed,title,tags,body,hash,expires}=row
      check(positive(id)&&positive(rev),'KEY')
      if(table==='books'){
        check([0,1].includes(trashed)&&(!trashed||parent===null),'TRASH')
        books.set(id,{parent,rev,trashed,seen:0})
        stats.trash+=trashed
      }else if(table==='versions'){
        check(++books.get(id).seen===rev,'GAP')
        check(valid(title,180)&&title.trim()&&valid(body,500000),'LIMIT')
        check(valid(tags,500),'TAGS')
        last=[id,rev]
        stats.maxBytes=Math.max(stats.maxBytes,row.b_body.length)
        if(classify){
          const reason=readMarkdown(row.b_body).warnings[0]?.code??'KEEP_ORIGINAL'
          stats.reasons[reason]=(stats.reasons[reason]??0)+1
        }
      }else{
        check(/^[0-9a-f]{64}$/.test(hash)&&!books.get(id).trashed,'LINK')
        if(expires<=at)stats.expired++
      }
    }
    if(other)check(other.next().done,'EXTRA')
  }
  const done=new Set()
  for(const [id,b] of books){
    check(b.rev===b.seen,'LATEST')
    const path=new Set()
    for(let n=id;n!==null&&!done.has(n);n=books.get(n).parent){
      check(!path.has(n)&&(books.get(n).parent===null||books.get(books.get(n).parent)?.trashed===0),'PARENT')
      path.add(n)
    }
    for(const n of path)done.add(n)
  }
  if(phase){
    const marker=copy.prepare('SELECT * FROM migration_state').all()
    const [m]=marker
    check(marker.length===1&&m.name==='solo'&&m.phase===phase&&m.source_manifest===manifest&&
      m.tool_version===tool&&m.last_id===last[0]&&m.last_rev===last[1],'MARKER')
    check(!copy.prepare('SELECT 1 FROM receipts').get(),'RECEIPT')
    const content=copy.prepare('SELECT * FROM version_content ORDER BY id,rev').iterate()
    for(const {id,rev,b_body} of stream(source,'versions')){
      const c=content.next().value
      check(c?.id===id&&c.rev===rev&&c.kind==='markdown'&&
        [c.payload,c.schema_version,c.projection_version,c.payload_sha256].every(x=>x===null)&&
        c.body_sha256===createHash('sha256').update(b_body).digest('hex'),'CONTENT')
    }
    check(content.next().done,'EXTRA')
    if(phase==='active')validateDatabase(copy)
    else validateStage(copy,phase)
  }
  return stats
}
// After new writes the mutable hierarchy and links may legitimately differ.
// Require the entire v0 history and compare every v1 column to the stopped DB.
function continuity(source,changed,restored,{manifest,tool}){
  for(const db of [changed,restored]){
    shape(db,1,extended(changed))
    validateDatabase(db)
    const marker=db.prepare('SELECT * FROM migration_state').get()
    check(marker.source_manifest===manifest&&marker.tool_version===tool,'MARKER')
  }
  const old=stream(source,'versions')
  let pending=old.next()
  for(const row of stream(changed,'versions')){
    if(!pending.done&&pending.value.id===row.id&&pending.value.rev===row.rev){
      check(isDeepStrictEqual(pending.value,row),'HISTORY')
      pending=old.next()
    }
  }
  check(pending.done,'HISTORY')
  for(const name of [...Object.keys(columns),'version_content','receipts','migration_state',...(extended(changed)?['drafts','manifests','rich_grants']:[])]){
    const names=changed.prepare('PRAGMA table_info('+name+')').all().map(r=>r.name)
    const projection=names.flatMap(n=>['typeof('+n+')','CAST('+n+' AS BLOB)'])
    const sql='SELECT '+projection+' FROM '+name+' ORDER BY rowid'
    const rhs=restored.prepare(sql).iterate()
    for(const row of changed.prepare(sql).iterate())check(isDeepStrictEqual(row,rhs.next().value),'CONTINUITY')
    check(rhs.next().done,'EXTRA')
  }
  return {currentVersions:changed.prepare('SELECT count(*) n FROM versions').get().n,
    receipts:changed.prepare('SELECT count(*) n FROM receipts').get().n}
}
if(import.meta.main){
  let source,copy,changed
  try{
    const args=JSON.parse(readFileSync(0,'utf8'))
    source=open(args.source)
    if(args.copy)copy=open(args.copy)
    if(args.changed)changed=open(args.changed)
    const result=changed?continuity(source,changed,copy,args):compare(source,copy,args)
    console.log(JSON.stringify({...result,tables,node:process.version}))
  }catch(e){
    console.log(JSON.stringify({error:/^[A-Z_]+$/.test(e.message)?e.message:'INVALID'}))
    process.exitCode=5
  }finally{changed?.close();copy?.close();source?.close()}
}
