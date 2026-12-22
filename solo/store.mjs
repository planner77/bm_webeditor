import {verifyAssets} from './images.mjs'
import {extended,enable,settle,draftOperation} from './extensions.mjs'
import {display} from './dist/codec.mjs'
import {randomBytes} from 'node:crypto'
import {checkEnvelope,digest,positive,requestKey,requireThat,valid} from './protocol.mjs'
import {encode,convertible,snapshot,supported} from './content.mjs'
import {connect,receiptHash,validateDatabase,version} from './schema.mjs'

export {digest,requireThat}
export const token=()=>randomBytes(32).toString('base64url')
const stale='다른 창에서 변경했습니다. 초안을 내보낸 뒤 새로고침하세요.'
const upgrade='서식 문서입니다. 지원되는 클라이언트로 열어 주세요.'
const unavailable='저장소를 사용할 수 없습니다. 저장 여부를 확인하세요.'

// Normalize rev aliases and rich defaults. Raw Markdown is never parsed for storage.
function command(op,data){
  const {id,requestId,title,tags,parent,content,version:source,metadataOnly,convert}=data
  const v2=data.protocolVersion===2
  const base='baseRev' in data?data.baseRev:data.rev
  if(v2)requireThat(requestKey(requestId))
  if(op==='create')requireThat(base===undefined||base===0)
  else requireThat(positive(id)&&positive(base))
  let encoded
  if(op==='restore')requireThat(positive(source))
  else{
    requireThat(valid(title,180)&&title.trim()&&valid(tags,500)&&(parent===null||positive(parent)),
      400,'제목 1~180자, 태그 500자 이내로 입력하고 상위 문서를 확인하세요.')
    if(v2){
      if(metadataOnly!==undefined)requireThat(metadataOnly===true&&content===undefined&&convert===undefined)
      else encoded=encode(content,true,data.assets)
      if(metadataOnly)requireThat(data.assets===undefined)
      if(convert!==undefined)requireThat(convert===true&&encoded?.kind==='rich')
    }else if(op==='create'||'body' in data)encoded=encode({kind:'markdown',source:data.body},false)
  }
  const hash=v2?digest(JSON.stringify([op,id,base??0,source,parent,title,tags,metadataOnly,convert,
    encoded?.kind,encoded?.body_sha256,encoded?.payload_sha256,
    ...(data.assets===undefined&&data.ticket===undefined?[]:[data.assets,data.ticket])])):null
  return {id,requestId,title,tags,parent,source,convert,base,encoded,hash,v2,ticket:data.ticket}
}

function parentCheck(query,id,parent){
  const seen=new Set([id])
  while(parent!==null){
    requireThat(!seen.has(parent),409,'자기 자신이나 하위 문서 아래로 이동할 수 없습니다.')
    seen.add(parent)
    const row=query('SELECT parent FROM books WHERE id=? AND trashed=0').get(parent)
    requireThat(row,409,'상위 문서를 확인하세요.')
    parent=row.parent
  }
}

export function library(path,checkpoint=()=>{},readOnly=false){
  let db
  try{db=connect(path,readOnly)}catch{requireThat(false,503,unavailable)}
  const query=sql=>db.prepare(sql)
  let validated,failed=false
  function check(){
    if(failed)throw Error()
    const n=query('PRAGMA data_version').get().data_version
    if(validated!==n){
      try{validateDatabase(db)}catch{throw Error()}
      validated=n
    }
  }
  function load(id,rev){
    let row
    try{row=version(db,id,rev)}catch{throw Error()}
    requireThat(row,404,'해당 버전을 찾을 수 없습니다.')
    return row
  }
  function book(id){
    requireThat(positive(id))
    const b=query('SELECT * FROM books WHERE id=?').get(id)
    requireThat(b,404,'문서를 찾을 수 없습니다.')
    return b
  }
  function append(op,cmd){
    const {requestId,source,convert,base,hash,v2}=cmd
    let {id,title,tags,parent,encoded}=cmd
    if(v2){
      const prior=query("SELECT * FROM receipts WHERE owner_scope='solo' AND request_id=?").get(requestId)
      if(prior){
        requireThat(prior.input_hash===hash,409,'같은 요청 ID의 입력이 다릅니다.')
        return snapshot(load(prior.id,prior.rev),true)
      }
    }
    const b=op==='create'?null:book(id)
    if(b){
      requireThat(b.rev===base&&!b.trashed&&positive(base+1),409,stale)
      const current=load(id,base)
      requireThat(v2||current.kind==='markdown',409,upgrade)
      requireThat(supported(current),422,'읽기 전용 원본입니다.')
      if(op==='restore'){
        encoded=load(id,source)
        requireThat(v2||encoded.kind==='markdown',409,upgrade)
        requireThat(supported(encoded),422,'복원할 수 없는 형식입니다.')
        title=encoded.title
        tags=encoded.tags
        parent=b.parent
      }else if(!encoded)encoded=current
      else if(encoded.kind!==current.kind){
        requireThat(convert&&current.kind==='markdown',409,'원본 형식 전환 승인이 필요합니다.')
        requireThat(convertible(current.body),422,'원문을 안전하게 변환할 수 없습니다.')
      }else{
        requireThat(!convert)
        requireThat(current.schema_version!==2||encoded.schema_version===2,409,'v2 원본을 유지하세요.')
      }
    }
    if(op!=='restore'){
      title=title.trim()
      tags=[...new Set(tags.split(',').map(x=>x.trim()).filter(Boolean))].join(', ')
      requireThat(tags.length<=500,400,'쉼표 뒤 공백을 포함해 태그를 500자 이내로 입력하세요.')
    }
    parentCheck(query,id,parent)
    verifyAssets(path+'.images',encoded.assets)
    const rev=b?base+1:1
    if(b){
      const changed=query('UPDATE books SET parent=?,rev=? WHERE id=? AND rev=?').run(parent,rev,id,base)
      requireThat(changed.changes===1,409,stale)
    }else{
      id=query('INSERT INTO books(parent,rev) VALUES(?,1)').run(parent).lastInsertRowid
      requireThat(positive(id),503,unavailable)
    }
    checkpoint('books')
    const updated=Date.now()
    query('INSERT INTO versions VALUES(?,?,?,?,?,?)').run(id,rev,title,encoded.body,tags,updated)
    checkpoint('versions')
    query('INSERT INTO version_content VALUES(?,?,?,?,?,?,?,?)').run(id,rev,encoded.kind,
      encoded.schema_version,encoded.payload,encoded.body_sha256,encoded.payload_sha256,encoded.projection_version)
    checkpoint('version_content')
    if(encoded.assets){
      enable(db)
      const value=JSON.stringify(encoded.assets)
      query('INSERT INTO manifests VALUES(?,?,?,?)').run(id,rev,value,digest(value))
    }
    if(cmd.ticket!==undefined)settle(db,cmd.ticket,cmd.id,base??0)
    if(v2){
      query("INSERT INTO receipts VALUES('solo',?,?,?,?,?)")
        .run(requestId,hash,id,rev,receiptHash(requestId,hash,id,rev))
      checkpoint('receipts')
    }
    const result=snapshot({...encoded,id,rev,title,tags,updated},v2)
    return v2?result:{...result,parent,trashed:0}
  }
  function execute(op,data){
    const {id,version:source}=data
    const v2=data.protocolVersion===2
    if(['draft','drafts','discard','claim'].includes(op))return draftOperation(db,op,data,assets=>verifyAssets(path+'.images',assets))
    if(op==='read'){
      requireThat(valid(data.key,64))
      const link=query('SELECT l.id,l.rev FROM links l JOIN books b USING(id) WHERE hash=? AND expires>? AND trashed=0')
        .get(digest(data.key),Date.now())
      requireThat(link,404,'유효하지 않거나 만료된 링크입니다.')
      const row=load(link.id,link.rev)
      const {title,body,rev,updated}=row
      if(row.kind==='rich'){
        requireThat(v2&&supported(row)&&query('SELECT 1 FROM rich_grants WHERE id=? AND rev=? AND hash=?').get(link.id,rev,digest(data.key)),404)
        return {title,rev,updated,display:display(JSON.parse(row.payload))}
      }
      return {title,body,rev,updated}
    }
    const extra=v2?',kind,schema_version AS schemaVersion':''
    // One owner-only read transaction. A cold open never needs draft contents.
    if(op==='workspace'){
      const list=execute('list',data)
      const current=list.find(row=>!row.trashed)
      const first=current?execute('get',{protocolVersion:2,id:current.id}):null
      const draftCount=extended(db)?query("SELECT count(*) n FROM drafts WHERE owner_scope='solo' AND payload IS NOT NULL").get().n:0
      return {list,first,draftCount}
    }
    if(op==='list'){
      const q=data.q??''
      requireThat(valid(q,200))
      // Keep the unfiltered path independent of the size of every document body.
      const filter=q?' WHERE instr(lower(title||char(10)||body||char(10)||tags),lower(?))>0':''
      const statement=query(`SELECT b.id,parent,b.rev,trashed,title,tags,updated,l.rev AS shared,l.expires${extra}
        FROM books b JOIN versions v USING(id,rev) JOIN version_content USING(id,rev)
        LEFT JOIN links l ON l.id=b.id AND l.expires>?
        ${filter} ORDER BY updated DESC,b.id DESC`)
      return q?statement.all(Date.now(),q):statement.all(Date.now())
    }
    const b=book(id)
    if(op==='history')return query(`SELECT rev,title,updated${extra} FROM versions
      JOIN version_content USING(id,rev) WHERE id=? ORDER BY rev DESC`).all(id)
    if(op==='get')return {...b,...snapshot(load(id,b.rev),v2)}
    if(op==='version'){
      requireThat(positive(source))
      return snapshot(load(id,source),v2)
    }
    if(op==='revoke'){
      query('DELETE FROM links WHERE id=?').run(id)
      return {}
    }
    requireThat(['recover','trash','share'].includes(op))
    requireThat(b.rev===('baseRev' in data?data.baseRev:data.rev),409,stale)
    const current=load(id,b.rev)
    if(op==='share')requireThat(v2||current.kind==='markdown',422,'서식 문서는 아직 공유할 수 없습니다.')
    requireThat(v2||current.kind==='markdown',409,upgrade)
    requireThat(supported(current),422)
    if(op==='recover'){
      requireThat(b.trashed)
      query('UPDATE books SET trashed=0,parent=NULL WHERE id=?').run(id)
      return {id}
    }
    requireThat(!b.trashed,409,'휴지통에 있는 문서입니다.')
    if(op==='trash'){
      requireThat(!query('SELECT 1 FROM books WHERE parent=?').get(id),409,'하위 문서를 먼저 이동하세요.')
      query('UPDATE books SET trashed=1,parent=NULL WHERE id=?').run(id)
      query('DELETE FROM links WHERE id=?').run(id)
      return {}
    }
    const key=token(),expires=Date.now()+7*86400000
    query('INSERT OR REPLACE INTO links VALUES(?,?,?,?)').run(id,b.rev,digest(key),expires)
    if(current.kind==='rich'){
      enable(db)
      query('INSERT INTO rich_grants VALUES(?,?,?)').run(id,b.rev,digest(key))
    }
    return {key,expires}
  }
  function transaction(write,fn){
    try{
      db.exec(write?'BEGIN IMMEDIATE':'BEGIN')
      check()
      const result=fn()
      if(write)checkpoint('beforeCommit')
      db.exec('COMMIT')
      if(write)checkpoint('afterCommit')
      return result
    }catch(e){
      try{if(db.isTransaction)db.exec('ROLLBACK')}catch{failed=true}
      if(e.status)throw e
      requireThat(false,503,unavailable)
    }
  }
  const ready=()=>transaction(false,()=>true)
  try{ready()}catch(e){db.close();throw e}
  return {
    run(op,data){
      checkEnvelope(op,data)
      if(readOnly)requireThat(['read','list','history','version','get','drafts'].includes(op),403,'읽기 전용 점검 중입니다.')
      if(['create','save','restore'].includes(op)){
        const cmd=command(op,data)
        return transaction(true,()=>append(op,cmd))
      }
      return transaction(!['workspace','drafts','read','list','get','history','version'].includes(op),()=>execute(op,data))
    },
    // Internal capability only. No arbitrary query or HTTP operation.
    aiRead(documents,includeBody=false){
      requireThat(!readOnly,403)
      return transaction(false,()=>{
        const columns=includeBody?',tags,body,payload':''
        // Even historical reads require a live, unchanged head.
        const find=query(`SELECT parent,title,updated,kind,schema_version${columns}
          FROM versions v JOIN version_content USING(id,rev) JOIN books b ON b.id=v.id
          WHERE b.id=? AND b.rev=? AND b.trashed=0 AND v.rev=?`)
        return documents.map(({id,rev,version=rev})=>{
          const row=find.get(id,rev,version)
          requireThat(row&&supported(row),409,'조회할 저장본이 변경되었습니다. 다시 선택하세요.')
          return {id,rev:version,...row}
        })
      })
    },
    ready,close:()=>db.close()
  }
}
