import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {Worker} from 'node:worker_threads'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,readdirSync,statSync,existsSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import {hash} from 'node:crypto'
import {library,token} from '../../store.mjs'
import {site} from '../../server.mjs'
import {copyDatabase} from '../../backup.mjs'

const sha=value=>hash('sha256',value)
const fixture=name=>JSON.parse(readFileSync(new URL('../'+name+'.json',import.meta.url)))
const originals=[...fixture('codec/originals'),fixture('model/m2').content.source]
const adr=fixture('model/adr')
const rich=document=>({kind:'rich',document})
const markdown=source=>({kind:'markdown',source})
const v2={protocolVersion:2}
const meta={parent:null,title:'합성',tags:'a, b'}
const create={...v2,...meta,requestId:'create',content:markdown('# Example')}
const save={...create,requestId:'save',id:1,baseRev:1,content:markdown('second')}
const restore={...v2,requestId:'restore',id:1,baseRev:2,version:1}
const pathFor=t=>{
  const dir=mkdtempSync(tmpdir()+'/v03-')
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return dir+'/solo.db'
}
function setup(t){
  const path=pathFor(t), db=library(path)
  t.after(()=>db.close())
  return {path,...db}
}
function sql(path,fn,readOnly=false){
  const db=new DatabaseSync(path,{readOnly})
  try{return fn(db)}finally{db.close()}
}
const exec=(path,stmt)=>sql(path,d=>d.exec(stmt))
function dump(path){
  return sql(path,d=>Object.fromEntries(d.prepare("SELECT name FROM sqlite_schema WHERE type='table' ORDER BY name").all()
    .map(({name})=>[name,d.prepare('SELECT *'+(name==='versions'?',hex(body) bytes':name==='version_content'?',hex(payload) bytes':'')+
      ' FROM '+name+' ORDER BY rowid').all()])),true)
}
const status=n=>({status:n})
const password=token(),origin='https://example.invalid'
async function session(t,path){
  const worker=new Worker(new URL('./worker.mjs',import.meta.url),{workerData:{path,password,origin}})
  t.after(()=>worker.terminate())
  const [port]=await once(worker,'message')
  const url='http://127.0.0.1:'+port
  let cookie=''
  async function post(body,code=200,headers={}){
    const res=await fetch(url+'/api',{method:'POST',headers:{origin,cookie,'content-type':'application/json',...headers},
      body:typeof body==='string'||Buffer.isBuffer(body)?body:JSON.stringify(body)})
    if(code!==null)assert.equal(res.status,code)
    else return res.status
    if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
    const value=await res.json()
    if(code!==200){
      assert.deepEqual(Object.keys(value),['error'])
      assert.doesNotMatch(value.error,/sqlite|select |insert |\/tmp|secret|payload|stack/i)
    }
    return value
  }
  const login=()=>post({op:'login',password})
  await login()
  return {post,login,url,worker}
}

test('V03-01 D1 existing empty/v0 files never initialized, exact bytes and SQL preserved',t=>{
  for(const kind of ['empty','v0','tree']){
    const path=pathFor(t)
    writeFileSync(path,'')
    if(kind!=='empty')exec(path,`
      CREATE TABLE books(id INTEGER PRIMARY KEY,parent INTEGER REFERENCES books,rev INTEGER NOT NULL,trashed INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE versions(id INTEGER REFERENCES books,rev INTEGER,title TEXT NOT NULL,body TEXT NOT NULL,tags TEXT NOT NULL,updated INTEGER NOT NULL,PRIMARY KEY(id,rev));
      CREATE TABLE links(id INTEGER PRIMARY KEY,rev INTEGER,hash TEXT UNIQUE NOT NULL,expires INTEGER NOT NULL,FOREIGN KEY(id,rev) REFERENCES versions(id,rev));`)
    if(kind==='tree')exec(path,`INSERT INTO books VALUES(1,NULL,2,0),(2,1,1,0),(3,NULL,1,1);
      INSERT INTO versions VALUES(1,1,'one','a'||char(13,10),'',1),(1,2,'two','b','',2),(2,1,'child','','',3),(3,1,'bin','','',4);
      INSERT INTO links VALUES(1,1,'${sha('key')}',100);`)
    const before=dump(path),bytes=sha(readFileSync(path))
    assert.throws(()=>library(path),status(503))
    assert.equal(sha(readFileSync(path)),bytes)
    assert.deepEqual(dump(path),before)
  }
})
test('V03-01 fresh generation, constraints and refusal of partial, orphan, cycle and damaged data',t=>{
  const {path,run}=setup(t)
  run('create',create)
  sql(path,d=>{
    assert.equal(d.prepare('PRAGMA user_version').get().user_version,1)
    assert.equal(d.prepare('PRAGMA foreign_keys').get().foreign_keys,1)
    for(const stmt of ['INSERT INTO version_content SELECT * FROM version_content',
      'UPDATE version_content SET id=2','UPDATE version_content SET id=NULL',
      "UPDATE version_content SET kind='rich'","UPDATE version_content SET payload='x'",
      'INSERT INTO receipts SELECT * FROM receipts','UPDATE receipts SET rev=2'])
      assert.throws(()=>d.exec(stmt),/constraint/i)
  })
  for(const stmt of ['PRAGMA user_version=2','DROP TABLE receipts',"UPDATE migration_state SET phase='verified'",
    "UPDATE migration_state SET phase='copying'",'UPDATE books SET parent=id','UPDATE books SET rev=2',
    'DELETE FROM version_content','UPDATE versions SET rev=NULL','UPDATE version_content SET id=2',
    "UPDATE versions SET body=CAST(x'ff' AS TEXT)","UPDATE receipts SET input_hash=printf('%064d',0)||'x'"]){
    const file=pathFor(t)
    writeFileSync(file,readFileSync(path))
    exec(file,'PRAGMA foreign_keys=OFF; PRAGMA ignore_check_constraints=ON;'+stmt)
    assert.throws(()=>library(file),status(503),stmt)
  }
})
test('V03-02 M1/M2 metadata, legacy and v2 copies preserve UTF-8 and fixed snapshots',t=>{
  const {path,run}=setup(t)
  const parent=run('create',{...meta,body:'parent'}).id
  for(const [i,source] of originals.entries()){
    const {id}=run('create',{...create,requestId:'m'+i,content:markdown(source)})
    const key=run('share',{id,rev:1})
    run('save',{...meta,id,rev:1,title:'renamed'})
    run('save',{...meta,id,rev:2,tags:'b',body:source})
    run('save',{...meta,...v2,id,baseRev:3,metadataOnly:true,requestId:'meta'+i,parent})
    const result=run('restore',{id,version:1,rev:4})
    assert.deepEqual([result.title,result.tags,result.parent,result.body],[meta.title,meta.tags,parent,source])
    assert.equal(run('get',{id}).body,source)
    assert.equal(run('read',key).body,source)
    assert.equal(run('history',{id}).length,5)
    assert.equal(run('version',{...v2,id,version:2}).content.source,source)
    const {versions,version_content:contents}=dump(path)
    for(const row of versions.filter(r=>r.id===id))assert.equal(row.bytes,Buffer.from(source).toString('hex').toUpperCase())
    for(const row of contents.filter(r=>r.id===id))assert.deepEqual([row.body_sha256,row.payload],[sha(source),null])
  }
})
test('V03-03 R1 independent projection and canonical bytes, invalid schema, references and S1 bounds',t=>{
  const {run,path}=setup(t)
  const doc=fixture('model/r1').content.document
  const refs=doc.blocks.splice(4)
  const result=run('create',{...create,content:rich(doc)})
  assert.deepEqual(result.content.document,doc)
  const before=dump(path)
  const sorted=value=>Array.isArray(value)?value.map(sorted):value&&typeof value==='object'?
    Object.fromEntries(Object.keys(value).sort().map(k=>[k,sorted(value[k])])):value
  const payload=JSON.stringify(sorted(doc))
  const expected='항목\n\n\\# 제목 아님\r\n\n\\=1\\+1'
  assert.equal(before.versions[0].body,expected)
  assert.equal(before.version_content[0].payload,payload)
  assert.equal(before.version_content[0].payload_sha256,sha(payload))
  assert.equal(before.version_content[0].body_sha256,sha(expected))
  assert.equal(run('list',{q:'항목'}).length,1)
  assert.equal(run('list',{q:'example.org'}).length,0)
  const reject=(document,code=422)=>assert.throws(()=>run('create',{...create,requestId:'bad',content:rich(document)}),status(code))
  for(const ref of refs)reject({...doc,blocks:[...doc.blocks,ref]})
  for(const change of [d=>d.schemaVersion++,d=>d.body='forged',d=>d.blocks[2].rows[0].cells[0].colspan=1,
    d=>d.blocks[0].id='b2',d=>d.blocks[0].content[0].marks=[{type:'link',href:'javascript:bad'}],
    d=>d.blocks[0].content=Array(99999).fill({type:'hardBreak'}),
    d=>{for(let i=0;i<32;i++)d.blocks=[{type:'quote',id:'q'+i,blocks:d.blocks}]}]){
    const d=structuredClone(adr)
    change(d)
    reject(d)
  }
  const rows=Array.from({length:501},(_,i)=>({id:'r'+i,cells:[]}))
  rows[0].cells.push({id:'c',col:0,rowspan:501,colspan:100,blocks:[{id:'s',type:'rule'}]})
  reject({...adr,blocks:[{type:'table',id:'t',columns:Array(100).fill(null),rows}]})
  reject({...adr,blocks:[{type:'codeBlock',id:'x',language:'text',text:'#'.repeat(250001)}]},413)
  reject({...adr,blocks:[{type:'paragraph',id:'x',content:Array(90000).fill({type:'text',text:'한글자료'})}]},413)
  assert.deepEqual(dump(path),before)
})
test('V03-04 raw HTTP length inclusive, UTF-16 limits and strict JSON grammar',async t=>{
  const {path}=setup(t)
  const {post}=await session(t,path)
  const input=JSON.stringify({...create,op:'create'})
  for(const n of [3199999,3200000,3200001])await post(input+' '.repeat(n-Buffer.byteLength(input)),n>3200000?413:200)
  for(const n of [100000,499999,500000,500001])
    await post({...create,op:'create',requestId:'s'+n,content:markdown('🙂'+'a'.repeat(n-2))},n>500000?413:200)
  await post({...create,op:'create',title:'x'.repeat(180),tags:'t'.repeat(500),requestId:'edge'})
  const before=dump(path)
  for(const raw of ['{','null','{"op":"list","o\\u0070":"save"}','{"op":"list","q":{"a":1,"a":2}}',
    '{"op":"list","q":"\\u0000"}','{"op":"list","q":"\\ud800"}','['.repeat(81)+']'.repeat(81),
    Buffer.concat([Buffer.from('{"op":"list","q":"'),Buffer.from([0xff]),Buffer.from('"}')])])await post(raw,400)
  await post({...v2,op:'list',q:'"k":1, "k":2'})
  for(const changes of [{title:'x'.repeat(181)},{tags:'t'.repeat(501)},{requestId:'a'.repeat(65)},
    {requestId:null},{content:null},{content:undefined},{content:rich(null)},{body:'fake'},{projection:'fake'},
    {content:{kind:'markdown',source:'',payload:'fake'}},{baseRev:1},{baseRev:null}])
    await post({...create,op:'create',...changes},400)
  await post({...create,op:'create',content:rich({...adr,schemaVersion:2})},422)
  await post({...create,op:'create',content:{kind:'html'}},422)
  assert.deepEqual(dump(path),before)
})
test('V03-05 independent HTTP workers serialize competing writers, cross-parent moves, lock and overflow',async t=>{
  const {run,path}=setup(t)
  run('create',create)
  const [a,b]=await Promise.all([session(t,path),session(t,path)])
  const race=async(first,second)=>{
    const codes=await Promise.all([a.post({...first,op:'save'},null),b.post({...second,op:'save'},null)])
    assert.deepEqual(codes.sort(),[200,409])
  }
  await race(save,{...save,requestId:'race',content:markdown('other')})
  assert.equal(dump(path).receipts.length,2)
  assert.equal(run('history',{id:1}).length,2)
  await b.post({...save,op:'save',requestId:'stale'},409)
  run('create',{...create,requestId:'parent'})
  await race({...save,baseRev:2,parent:2,requestId:'left'},{...save,id:2,parent:1,requestId:'right'})
  assert.equal(dump(path).books.filter(b=>b.parent).length,1)
  const lock=new DatabaseSync(path)
  lock.exec('BEGIN IMMEDIATE')
  try{await a.post({...create,op:'create',requestId:'locked'},503)}finally{lock.close()}
  assert.equal(dump(path).receipts.length,4)
  const other=setup(t)
  other.run('create',{...meta,body:''})
  exec(other.path,`PRAGMA foreign_keys=OFF;UPDATE books SET rev=9007199254740991;
    UPDATE versions SET rev=9007199254740991;UPDATE version_content SET rev=9007199254740991`)
  assert.throws(()=>other.run('save',{...save,baseRev:Number.MAX_SAFE_INTEGER}),status(409))
})
test('V03-06 concurrent and lost responses replay original snapshots after new login and restart',async t=>{
  const {path}=setup(t)
  const a=await session(t,path),b=await session(t,path)
  const ops=[{...create,op:'create'},{...save,op:'save'},{...restore,op:'restore'}]
  const results=[]
  for(const data of ops){
    const [x,y]=await Promise.all([a.post(data),b.post(data)])
    assert.deepEqual(x,y)
    results.push(x)
    await b.post({...data,...(data.op==='restore'?{version:2}:{tags:'other'})},409)
  }
  await a.login()
  await b.worker.terminate()
  const c=await session(t,path)
  for(const [i,data] of ops.entries()){
    assert.deepEqual(await a.post(data),results[i])
    assert.deepEqual(await c.post(data),results[i])
  }
  assert.deepEqual(await c.post({...ops[1],rev:1}),results[1])
  await c.post({...ops[1],rev:2},400)
  assert.equal(dump(path).versions.length,3)
  const lost=setup(t)
  for(const [i,data] of ops.entries()){
    const client=await session(t,lost.path)
    client.worker.postMessage('discard')
    await once(client.worker,'message')
    await assert.rejects(client.post(data),/fetch failed/)
    await client.worker.terminate()
    assert.equal(dump(lost.path).receipts.length,i+1)
    const retry=await session(t,lost.path)
    const recovered=await retry.post(data)
    assert.equal(recovered.rev,i+1)
    assert.equal(dump(lost.path).versions.length,i+1)
  }
})
test('V03-07 rollback across every SQL stage and crash immediately before/after commit',t=>{
  for(const [op,data] of [['create',create],['save',save],['restore',restore]]){
    const path=pathFor(t)
    const seed=library(path)
    if(op!=='create'){
      seed.run('create',create)
      seed.run('share',{id:1,rev:1})
      if(op==='restore')seed.run('save',save)
    }
    seed.close()
    const before=dump(path)
    for(const stage of ['books','versions','version_content','receipts','beforeCommit']){
      let hit=false
      const db=library(path,step=>{if(step===stage){hit=true;throw Error('secret')}})
      assert.throws(()=>db.run(op,data),status(503))
      assert.ok(hit)
      assert.deepEqual(dump(path),before)
      db.close()
      library(path).close()
      assert.deepEqual(dump(path),before)
    }
    for(const stage of ['beforeCommit','afterCommit']){
      const script=`import {library} from './store.mjs'
        library(process.argv[1],step=>{if(step===process.argv[2])process.kill(process.pid,'SIGKILL')})
          .run(process.argv[3],JSON.parse(process.argv[4]))`
      const child=spawnSync(process.execPath,['--input-type=module','-e',script,path,stage,op,JSON.stringify(data)])
      assert.equal(child.signal,'SIGKILL')
      const db=library(path)
      if(stage==='beforeCommit')assert.deepEqual(dump(path),before)
      else{
        const after=dump(path)
        assert.equal(after.receipts.length,before.receipts.length+1)
        assert.deepEqual(after.links,before.links)
        assert.equal(db.run(op,data).rev,before.versions.length+1)
        assert.deepEqual(dump(path),after)
      }
      db.close()
    }
  }
})
test('V03-08 restore exact MD and rich originals across format changes without moving or repointing',t=>{
  const {run,path}=setup(t)
  const source='\ufeff# Example\r\n'
  run('create',{...create,content:markdown(source)})
  const key=run('share',{id:1,rev:1})
  const {id:parent}=run('create',{...meta,body:''})
  const convert={...save,content:rich(adr),convert:true}
  assert.throws(()=>run('save',{...save,content:rich(adr)}),status(409))
  run('save',convert)
  assert.throws(()=>run('save',{...save,baseRev:2,requestId:'reverse'}),status(409))
  run('save',{...save,parent,baseRev:2,requestId:'third',title:'third',content:rich({...adr,blocks:[adr.blocks[0]]})})
  const original=dump(path)
  for(const [op,extra] of [['get',{}],['save',{...meta,body:'bad'}],['restore',{version:1}],['version',{version:2}]]){
    assert.throws(()=>run(op,{...extra,id:1,rev:3}),status(409))
  }
  assert.deepEqual(run('restore',{...restore,baseRev:3}).content,markdown(source))
  assert.throws(()=>run('restore',{id:1,version:2,rev:4}),status(409))
  assert.deepEqual(run('restore',{...restore,baseRev:4,version:2,requestId:'again'}).content,rich(adr))
  assert.equal(run('get',{...v2,id:1}).parent,parent)
  const after=dump(path)
  assert.deepEqual(original.links,after.links)
  assert.equal(run('read',key).body,source)
  for(const table of ['versions','version_content']){
    assert.deepEqual(after[table].slice(0,4),original[table])
    for(const [from,to] of [[1,4],[2,5]]){
      const rows=after[table].filter(r=>r.id===1)
      assert.deepEqual({...rows[to-1],rev:from,updated:0},{...rows[from-1],updated:0})
    }
  }
  const bad=run('create',{...meta,body:originals.at(-1)})
  assert.throws(()=>run('save',{...convert,id:bad.id,requestId:'unsupported'}),status(422))
})
test('V03-09 owner boundaries, public MD only, no legacy overwrite or AI payload',async t=>{
  const {path,run}=setup(t)
  const {post}=await session(t,path)
  await post({...create,op:'create'})
  const key=await post({op:'share',id:1,rev:1})
  await post({...save,op:'save',content:rich(adr),convert:true})
  const info=await post({op:'status'})
  assert.deepEqual([info.protocolVersion,info.richUI,info.richSharing],[2,false,false])
  for(const op of ['get','version','save','restore','history','list','share','trash','revoke','assist']){
    await post({op,...v2,id:1},401,{cookie:''})
    await post({op,...v2,id:1},403,{origin:'https://other.invalid'})
  }
  await post({op:'get',id:1,protocolVersion:3},422)
  await post({op:'save',id:1,rev:2,...meta,body:'old'},409)
  await post({op:'share',id:1,rev:2},422)
  for(const args of [{content:rich(adr)},{id:1},{payload:'secret'}])
    await post({op:'assist',...args},400)
  for(const op of ['list','history']){
    const rows=await post({op,...v2,...(op==='history'?{id:1}:{})})
    assert.doesNotMatch(JSON.stringify(rows),/body|payload|content|hash|requestId|인수 점검/)
  }
  const shared=await post({op:'read',key:key.key,id:1,version:2},200,{cookie:''})
  assert.deepEqual(Object.keys(shared).sort(),['body','rev','title','updated'])
  assert.equal(shared.body,'# Example')
  run('revoke',{id:1})
  await post({op:'read',key:key.key},404)
  assert.equal(dump(path).versions.length,2)
})
test('V03-10 clone and disaster restore preserve every original and receipt, revoke only on disaster',async t=>{
  const {run,path}=setup(t)
  run('create',create)
  const link=run('share',{id:1,rev:1})
  run('save',{...save,content:rich(adr),convert:true})
  const result=run('restore',restore)
  const before=dump(path)
  const clone=pathFor(t),disaster=pathFor(t)
  await copyDatabase(path,clone)
  await assert.rejects(copyDatabase(path,clone),{code:'EEXIST'})
  await copyDatabase(clone,disaster,true)
  assert.deepEqual(dump(clone),before)
  assert.deepEqual(dump(path),before)
  const db=library(disaster)
  assert.deepEqual(db.run('restore',restore),result)
  assert.throws(()=>db.run('read',link),status(404))
  db.close()
  assert.deepEqual(dump(disaster),{...before,links:[]})
  await assert.rejects(copyDatabase(path,path+'/missing/out'))
  assert.deepEqual(dump(path),before)
})
test('V03-10 tamper detection on access, ready, restore and backup, future raw payload read-only',async t=>{
  for(const stmt of ["UPDATE version_content SET payload='{}'","UPDATE version_content SET payload_sha256=lower(hex(randomblob(32)))",
    "UPDATE version_content SET body_sha256=lower(hex(randomblob(32)))","UPDATE receipts SET input_hash=upper(input_hash)",
    "UPDATE versions SET tags=printf('%0501d',1)","UPDATE versions SET body='secret'","DELETE FROM version_content","DROP TABLE receipts","PRAGMA user_version=3"]){
    const {run,path,ready}=setup(t)
    run('create',{...create,content:rich(adr)})
    exec(path,stmt)
    const before=dump(path)
    assert.throws(ready,status(503))
    assert.throws(()=>run('get',{...v2,id:1}),status(503))
    assert.throws(()=>run('restore',{...restore,baseRev:1}),status(503))
    const dest=pathFor(t)
    await assert.rejects(copyDatabase(path,dest))
    assert.equal(existsSync(dest),false)
    assert.deepEqual(dump(path),before)
  }
  const {run,path}=setup(t)
  run('create',{...create,content:rich(adr)})
  const raw=JSON.stringify({...adr,schemaVersion:2})
  sql(path,d=>d.prepare('UPDATE version_content SET schema_version=2,payload=?,payload_sha256=?').run(raw,sha(raw)))
  assert.deepEqual(run('get',{...v2,id:1}).content,{kind:'rich',schemaVersion:2,readOnly:true,payload:raw})
  assert.throws(()=>run('restore',{...restore,baseRev:1}),status(422))
  assert.throws(()=>run('save',save),status(422))
})
test('V03-10 HTTP awaits async run, ready and close, with no SQL adapter assumptions',async()=>{
  const calls=[]
  let finish
  const closed=new Promise(resolve=>{finish=resolve})
  const delay=()=>new Promise(resolve=>setImmediate(resolve))
  const server=site({OWNER_PASSWORD:password,PUBLIC_ORIGIN:origin},()=>({
    async run(op,data){await delay();calls.push([op,data.baseRev]);return {rev:2}},
    async ready(){await delay();calls.push('ready');return true},
    async close(){await delay();calls.push('close');finish()}
  }))
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const url='http://127.0.0.1:'+server.address().port
  try{
    assert.deepEqual(await (await fetch(url+'/readyz')).json(),{ready:true})
    const headers={origin,'content-type':'application/json'}
    const post=body=>fetch(url+'/api',{method:'POST',headers,body:JSON.stringify(body)})
    headers.cookie=(await post({op:'login',password})).headers.get('set-cookie').split(';')[0]
    assert.deepEqual(await (await post({...save,op:'save'})).json(),{rev:2})
  }finally{server.close()}
  await closed
  assert.deepEqual(calls,['ready',['save',1],'close'])
})

test('V03-04 normalized tags cannot strand an uneditable version',t=>{
  const {run,path}=setup(t)
  const tags=Array.from({length:150},(_,i)=>i).join(',')
  assert.equal(tags.length,489)
  assert.throws(()=>run('create',{...create,tags}),status(400))
  assert.equal(dump(path).versions.length,0)
})
test('V03-10 disaster output remains absent before link purge, failure and destination race',async t=>{
  const {run,path}=setup(t)
  run('create',create)
  const key=run('share',{id:1,rev:1})
  const target=pathFor(t)
  const orig=DatabaseSync.prototype.exec
  let exposed,mode='disk'
  t.mock.method(DatabaseSync.prototype,'exec',function(stmt){
    if(stmt==='DELETE FROM links'){
      exposed=existsSync(target)
      if(mode==='disk')throw Error('simulated disk full')
      writeFileSync(target,'existing',{flag:'wx'})
    }
    return orig.call(this,stmt)
  })
  await assert.rejects(copyDatabase(path,target,true))
  assert.equal(exposed,false)
  assert.equal(existsSync(target),false)
  mode='race'
  await assert.rejects(copyDatabase(path,target,true),{code:'EEXIST'})
  assert.equal(readFileSync(target,'utf8'),'existing')
  assert.equal(run('read',key).rev,1)
})
test('V03-10 structurally valid receipt retargeting and hash corruption block replay',t=>{
  for(const stmt of ["UPDATE receipts SET rev=2 WHERE rev=1","UPDATE receipts SET input_hash=printf('%064d',1)"]){
    const {path,run}=setup(t)
    run('create',create)
    run('save',save)
    exec(path,stmt)
    assert.throws(()=>run('create',create),status(503))
  }
})
test('V03-04 rich text size reports 413 for one run, multiple runs and code',async t=>{
  const {path}=setup(t)
  const {post}=await session(t,path)
  const text='x'.repeat(500001)
  for(const block of [{type:'codeBlock',language:'text',text},
    {type:'paragraph',content:[{type:'text',text}]},
    {type:'paragraph',content:[{type:'text',text:text.slice(0,-1)},{type:'text',text:'y'}]}]){
    await post({...create,op:'create',content:rich({...adr,blocks:[{...block,id:'one'}]})},413)
  }
  assert.equal(dump(path).versions.length,0)
})
test('V03-08 untouched historical title and tags survive both restore protocols',t=>{
  const {run,path}=setup(t)
  run('create',{...meta,body:'one'})
  run('save',{...meta,body:'two',id:1,rev:1})
  exec(path,"UPDATE versions SET title='  old  ', tags=' x,x, y ' WHERE rev=1")
  for(const restored of [run('restore',restore),run('restore',{id:1,version:1,rev:3})]){
    assert.deepEqual([restored.title,restored.tags],['  old  ',' x,x, y '])
  }
})
test('V03-01 reject empty UTF-16 active replica before accepting writes',t=>{
  const {path}=setup(t)
  const utf16=pathFor(t)
  const ddl=sql(path,d=>d.prepare('SELECT sql FROM sqlite_schema WHERE sql IS NOT NULL').all().map(r=>r.sql).join(';'))
  exec(utf16,`PRAGMA encoding='UTF-16';PRAGMA user_version=1;${ddl};
    INSERT INTO migration_state VALUES('solo','fresh','1',NULL,NULL,'active')`)
  assert.throws(()=>library(utf16),status(503))
})
test('V03-09 invalid public rich link and tampered MD block public reads and readiness',async t=>{
  for(const richLink of [true,false]){
    const {path,run}=setup(t)
    run('create',create)
    const key=run('share',{id:1,rev:1})
    run('save',{...save,convert:true,content:rich(adr)})
    const {post,url}=await session(t,path)
    exec(path,richLink?'UPDATE links SET rev=2':"UPDATE versions SET body='secret' WHERE rev=1")
    await post({op:'read',key:key.key},503,{cookie:''})
    assert.equal((await fetch(url+'/readyz')).status,503)
  }
})
test('V03-05 opening another adapter never releases an existing writer lock to an outside process',t=>{
  const {path}=setup(t)
  sql(path,d=>{
    d.exec('BEGIN IMMEDIATE')
    library(path).close()
    const child=spawnSync(process.execPath,['--input-type=module','-e',`
      import {DatabaseSync} from 'node:sqlite'
      const d=new DatabaseSync(process.argv[1])
      try{d.exec('BEGIN IMMEDIATE')}catch(e){if(e.errcode===5)process.exit(42);throw e}`,path])
    assert.equal(child.status,42)
    d.exec('ROLLBACK')
  })
})
test('V03-10 SIGKILL before share purge leaves only a private staging directory',t=>{
  const {path,run}=setup(t)
  run('create',create)
  const key=run('share',{id:1,rev:1})
  const target=pathFor(t)
  const child=spawnSync(process.execPath,['--input-type=module','-e',`
    import {DatabaseSync} from 'node:sqlite'
    import {copyDatabase} from './backup.mjs'
    const exec=DatabaseSync.prototype.exec
    DatabaseSync.prototype.exec=function(sql){
      if(sql==='DELETE FROM links')process.kill(process.pid,'SIGKILL')
      return exec.call(this,sql)
    }
    await copyDatabase(process.argv[1],process.argv[2],true)`,path,target])
  assert.equal(child.signal,'SIGKILL')
  assert.equal(existsSync(target),false)
  const dir=target.slice(0,target.lastIndexOf('/'))
  const staged=readdirSync(dir)
  assert.equal(staged.length,1)
  assert.match(staged[0],/^\.solo-copy-/)
  assert.equal(statSync(dir+'/'+staged[0]).mode&0o777,0o700)
  assert.equal(run('read',key).rev,1)
})
test('V03-03 metadata preserves canonical rich and key order does not change a receipt',t=>{
  const {path,run}=setup(t)
  const first=run('create',{...create,content:rich(adr)})
  const reordered={blocks:adr.blocks,schemaVersion:1,format:'bm.document'}
  const again=run('create',{...create,baseRev:0,content:rich(reordered)})
  assert.deepEqual(again,first)
  const {content,...cmd}=save
  const result=run('save',{...cmd,title:'changed',metadataOnly:true})
  assert.deepEqual(result.content,first.content)
  const [a,b]=dump(path).version_content
  assert.deepEqual({...a,rev:2},{...b})
})
test('V03-07 recover a hot v1 journal after page spill without publishing uncommitted rows',t=>{
  const path=pathFor(t)
  const db=library(path)
  db.run('create',create)
  db.close()
  const before=dump(path)
  const child=spawnSync(process.execPath,['--input-type=module','-e',`
    import {DatabaseSync} from 'node:sqlite'
    import {library} from './store.mjs'
    const exec=DatabaseSync.prototype.exec
    DatabaseSync.prototype.exec=function(sql){
      if(sql==='BEGIN IMMEDIATE')exec.call(this,'PRAGMA cache_size=2;PRAGMA cache_spill=ON')
      return exec.call(this,sql)
    }
    const db=library(process.argv[1],step=>{if(step==='beforeCommit')process.kill(process.pid,'SIGKILL')})
    db.run('save',{...JSON.parse(process.argv[2]),content:{kind:'markdown',source:'x'.repeat(500000)}})
  `,path,JSON.stringify(save)])
  assert.equal(child.signal,'SIGKILL')
  assert.ok(readFileSync(path+'-journal').subarray(0,8).some(Boolean))
  library(path).close()
  assert.deepEqual(dump(path),before)
})
test('V03-01 v0 hot journal and file stay byte-identical on refused startup',t=>{
  const path=pathFor(t)
  exec(path,'CREATE TABLE books(id INTEGER PRIMARY KEY, title TEXT); INSERT INTO books VALUES(1,\'old\')')
  const child=spawnSync(process.execPath,['--input-type=module','-e',`
    import {DatabaseSync} from 'node:sqlite'
    const d=new DatabaseSync(process.argv[1])
    d.exec("PRAGMA cache_size=2;BEGIN IMMEDIATE;UPDATE books SET title=zeroblob(500000)")
    process.kill(process.pid,'SIGKILL')
  `,path])
  assert.equal(child.signal,'SIGKILL')
  const fingerprints=()=>[path,path+'-journal'].map(f=>sha(readFileSync(f)))
  const before=fingerprints()
  assert.throws(()=>library(path),status(503))
  assert.deepEqual(fingerprints(),before)
})
test('V03-03 S1 table dimensions round-trip without expanding merged cells',t=>{
  const {run}=setup(t)
  for(const [height,width] of [[30,10],[100,30],[500,50]]){
    const rows=Array.from({length:height},(_,i)=>({id:'r'+i,cells:[]}))
    rows[0].cells.push({id:'c',col:0,rowspan:height,colspan:width,blocks:[adr.blocks[0]]})
    const content=rich({...adr,blocks:[{type:'table',id:'t',columns:Array(width).fill(null),rows}]})
    const {id}=run('create',{...create,content,requestId:'table-'+height})
    assert.deepEqual(run('get',{...v2,id}).content,content)
  }
})
