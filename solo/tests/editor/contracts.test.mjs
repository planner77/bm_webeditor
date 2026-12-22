import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import {library} from '../../store.mjs'
import {copyDatabase} from '../../backup.mjs'
import {grid,resize,tsv} from '../../editor/table.mjs'
import {importFile} from '../../editor/files.mjs'
import {exportFile} from '../../document/markdown/index.mjs'
import {validateDatabase} from '../../schema.mjs'
const r1=JSON.parse(readFileSync('tests/model/r1.json'))
const rich={title:r1.title,tags:r1.tags.join(', '),parent:null,assets:r1.assets,content:r1.content}
const md={title:'OLD',tags:'hidden',parent:null,content:{kind:'markdown',source:'v1\r\n'}}
function setup(t,checkpoint){
  const path=mkdtempSync(tmpdir()+'/solo-editor-')
  const db=library(path+'/db',checkpoint)
  t.after(()=>{db.close();rmSync(path,{recursive:true,force:true})})
  const run=(op,data={})=>db.run(op,{protocolVersion:2,...data})
  const patch=sql=>{
    const other=new DatabaseSync(path+'/db')
    try{other.exec(sql)}finally{other.close()}
  }
  return {run,db,path,patch}
}
const ticket=(seq,session='solo',draftKey='doc_1')=>({draftKey,session,seq})
const request=(seq,session)=>({ticket:ticket(seq,session),baseRev:1,change:{...md,title:'PRIVATE'+seq}})
test('V08 100 drafts, two tabs, late arrival, stale base and idempotent commit',t=>{
  const {run,db}=setup(t)
  run('create',{...md,requestId:'a'})
  const {key}=run('share',{id:1,rev:1})
  for(let i=1;i<=100;i++)assert.equal(run('draft',request(i)).seq,i)
  assert.throws(()=>run('draft',request(99)))
  assert.throws(()=>db.run('drafts',{}))
  assert.equal(run('history',{id:1}).length,1)
  assert.equal(run('list',{q:'PRIVATE'}).length,0)
  assert.equal(run('read',{key}).title,md.title)
  run('draft',request(1,'second'))
  const save={...md,id:1,baseRev:1,requestId:'b',ticket:ticket(99)}
  assert.deepEqual(run('save',save),run('save',save))
  assert.deepEqual(run('drafts').map(r=>r.seq).sort(),[1,100])
  assert.throws(()=>run('draft',request(101)))
  assert.throws(()=>run('discard',{ticket:ticket(99)}))
  run('discard',{ticket:ticket(100)})
  assert.equal(run('drafts').length,1)
  assert.throws(()=>run('save',{...save,requestId:'c'}))
})
test('V08 only one tab may acquire a recovered sequence',t=>{
  const {run}=setup(t)
  run('create',{...md,requestId:'a'})
  run('draft',request(1))
  run('claim',{ticket:ticket(1),session:'resumed'})
  assert.throws(()=>run('claim',{ticket:ticket(1),session:'rival'}),{status:409})
  run('draft',request(2,'resumed'))
  run('save',{...md,id:1,baseRev:1,requestId:'b',ticket:ticket(2)})
  assert.equal(run('drafts')[0].session,'resumed')
  assert.equal(run('drafts')[0].change.title,'PRIVATE2')
})
test('V08 atomic draft cleanup, lost acknowledgement, tombstone prevents resurrection',t=>{
  let fault
  const {run}=setup(t,label=>{if(label===fault)throw Error()})
  const a={ticket:ticket(1,'A','new_1'),baseRev:0}
  run('draft',{...a,change:md})
  const save={...a,...md,requestId:'a'}
  fault='beforeCommit'
  assert.throws(()=>run('create',save))
  assert.equal(run('drafts').length,1)
  fault='afterCommit'
  assert.throws(()=>run('create',save))
  fault=null
  assert.equal(run('create',save).rev,1)
  assert.equal(run('drafts').length,0)
  assert.throws(()=>run('draft',{...a,change:md}))
  assert.equal(run('list').length,1)
})
test('V09 both formats pin, replace, revoke, expire, trash',t=>{
  const {run,db,patch}=setup(t)
  for(const [i,value] of [md,rich].entries()){
    const id=i+1
    run('create',{...value,requestId:'a'+i})
    const share=()=>run('share',{id,rev:1}).key
    const first=share(),second=share()
    assert.throws(()=>run('read',{key:first}))
    assert.equal(run('read',{key:second}).title,value.title)
    run('revoke',{id})
    assert.throws(()=>run('read',{key:second}))
    const expiry=share()
    patch('UPDATE links SET expires=1')
    assert.throws(()=>run('read',{key:expiry}))
    const key=share()
    if(i)assert.throws(()=>db.run('read',{key}))
    run('save',{...value,id,baseRev:1,title:'new private',requestId:'b'+i})
    const visitor=run('read',{key})
    assert.equal(visitor.rev,1)
    assert.equal(visitor.title,value.title)
    assert.doesNotMatch(JSON.stringify(visitor),/"id"|assetId|snapshotId|schemaVersion|a1"|설비|도면|tags|hidden|private|payload/)
    run('trash',{id,rev:2})
    assert.throws(()=>run('read',{key}))
  }
})
test('V09 file round trip and hostile envelopes',async()=>{
  const raw=exportFile(r1)
  const load=(data,name='valid.bmdoc.json')=>importFile(new File([data],name))
  assert.deepEqual(await load(raw.bytes),r1)
  await assert.rejects(load(raw.bytes,'fake.md'))
  for(const data of ['{"x":0,"\\u0078":1}',new Uint8Array([255]),new Uint8Array(3200001),
    JSON.stringify(r1).replace('"fileVersion":1','"fileVersion":2,"fileVersion":1'),
    ...[{assets:[]},{fileVersion:2},{parent:1},{secret:true}].map(v=>JSON.stringify({...r1,...v}))])
    await assert.rejects(load(data))
})
test('V10 dimensions, rectangular merges, boundaries and inert formulas',()=>{
  let a=grid([['=2','+3'],['-4','@name']])
  assert.equal(tsv(a),"'=2\t'+3\n'-4\t'@name")
  const id=a.rows[0].cells[0].id
  a=resize(a,id,'right')
  assert.throws(()=>resize(a,a.rows[1].cells[0].id,'down'))
  a=resize(a,id,'down')
  assert.equal(a.rows[0].cells[0].blocks.length,4)
  a=resize(a,id,'header')
  a=resize(a,id,{width:80,height:40,border:'thin',fill:'#ffffff',align:'end',verticalAlign:'middle'})
  a=resize(a,id,'split')
  assert.equal(a.rows[1].cells.length,2)
  assert.equal(a.columns[0],80)
  assert.equal(a.rows[0].height,40)
  assert.equal(a.rows[0].cells[0].header,true)
  assert.throws(()=>grid([['one'],['two','three']]))
})
test('V10 immutable version manifests, backup continuity and disaster revocation',async t=>{
  const {run,path,patch,db}=setup(t)
  assert.throws(()=>run('create',{...rich,assets:undefined,requestId:'x'}))
  run('create',{...rich,requestId:'s'})
  run('draft',{...request(1),change:rich})
  const key=run('share',{id:1,rev:1}).key
  run('save',{...rich,id:1,baseRev:1,requestId:'s2',title:'new'})
  const restored=run('restore',{id:1,baseRev:2,version:1,requestId:'s3'})
  assert.deepEqual(restored.assets,r1.assets)
  assert.deepEqual(restored.content,r1.content)
  assert.equal(run('read',{key}).display[2].rows[0].cells[0].rowspan,2)
  assert.equal(run('list',{q:'항목'}).length,1)
  for(const disaster of [false,true]){
    const dest=path+'/copy'+disaster
    await copyDatabase(path+'/db',dest,disaster)
    const handle=new DatabaseSync(dest)
    validateDatabase(handle)
    assert.equal(handle.prepare('SELECT count(*) n FROM links').get().n,Number(!disaster))
    assert.equal(handle.prepare('SELECT count(*) n FROM drafts').get().n,1)
    handle.close()
  }
  patch('DELETE FROM manifests WHERE rev=1')
  assert.throws(()=>db.ready())
})
test('V08 c46510e receipts survive v2 extension fields',t=>{
  const {run,path}=setup(t)
  const input={title:'A',tags:'',parent:null,content:{kind:'markdown',source:'initial'}}
  const commands=[['create',{...input,requestId:'original'}],['save',{...input,id:1,baseRev:1,requestId:'save'}],
    ['restore',{id:1,baseRev:2,version:1,requestId:'restore'}]]
  for(const args of commands)run(...args)
  const other=new DatabaseSync(path+'/db')
  const hashes=other.prepare('SELECT input_hash FROM receipts ORDER BY rev').all().map(x=>x.input_hash)
  other.close()
  assert.deepEqual(hashes,[
    '9f550852d3c220e000e20cbd185fa996c383c06dc56e7837d89864a5b27e49bc',
    '456eafbc00ce63d5db34b2c5cb360a92e9a4e43d58ca34cab5a5f620cd2520e7',
    '322c0e6820559a08395533a5e8c3fb38c5525d25ac7e378a4a00163bcc205247'])
  for(const [i,args] of commands.entries())assert.equal(run(...args).rev,i+1)
  assert.equal(run('history',{id:1}).length,3)
})

import {changeAxis,rectangle,changeRange} from '../../editor/table.mjs'
test('I66-V01/02 span boundaries, retained identity, row-major merge, size and atomic rejection',()=>{
  const one=grid([['a']]),id=one.rows[0].cells[0].id
  for(const act of ['rowDelete','columnDelete','bad'])assert.throws(()=>changeAxis(one,id,act))
  const wide=grid([Array(256).fill('')])
  assert.throws(()=>changeAxis(wide,wide.rows[0].cells[0].id,'columnAfter'))
  const t=grid([['a','b','c','d'],['e','f','g','h'],['i','j','k','l']])
  t.columns[0]=120
  t.rows[0].height=32
  const a=t.rows[0].cells[0],f=t.rows[1].cells[1]
  a.header=true
  const m=changeRange(t,rectangle(t,a.id,'selectCell',f.id),'merge')
  assert.equal(tsv(m).split('\t')[0],'a b e f')
  assert.equal(t.rows[1].cells.length,4)
  assert.throws(()=>rectangle(m,m.rows[1].cells[0].id,'selectRow'))
  for(const [axis,target,span] of [['row',t.rows[1].cells[2],'rowspan'],['column',t.rows[2].cells[1],'colspan']]){
    const plus=changeAxis(m,target.id,axis+'Before')
    assert.equal(plus.rows[0].cells[0][span],3)
    assert.equal(changeAxis(m,a.id,axis+'After').rows[0].cells[0][span],2)
    const minus=changeAxis(plus,a.id,axis+'Delete')
    assert.deepEqual(minus.rows[0].cells[0],m.rows[0].cells[0])
    assert.equal(minus[axis==='row'?'columns':'rows'][0]?.height??minus.columns[0],axis==='row'?120:32)
  }
})

import {documentBlocks} from '../../tools.mjs'
import {plain} from '../../document/views/index.mjs'
test('I68-V05 mixed history, drafts, immutable share, AI, search, restore and backup',async t=>{
  const {run,path,db}=setup(t)
  const file=JSON.parse(readFileSync('tests/model/notes.json'))
  const value={...rich,content:file.content,assets:[]}
  run('create',{...rich,requestId:'one'})
  const read=()=>{const d=new DatabaseSync(path+'/db',{readOnly:true})
    try{return d.prepare('SELECT * FROM version_content ORDER BY rev').all()}finally{d.close()}}
  const first=read()
  run('draft',{ticket:ticket(1),baseRev:1,change:value})
  assert.deepEqual(run('drafts')[0].change,value)
  run('save',{...value,id:1,baseRev:1,requestId:'two',ticket:ticket(1)})
  assert.throws(()=>run('save',{...rich,id:1,baseRev:2,requestId:'downgrade'}),{status:409})
  assert.throws(()=>run('draft',{ticket:ticket(2),baseRev:2,change:rich}),{status:409})
  const {key}=run('share',{id:1,rev:2})
  const guest=run('read',{key})
  assert.doesNotMatch(JSON.stringify(guest),/Private|noteId|def1|section/)
  assert.equal(guest.display[0].content[2].number,1)
  const second=read()[1]
  assert.equal(second.schema_version,2)
  assert.equal(second.projection_version,'text-2')
  const body='m2[1] H2O[2]\n[1] 면적 단위\n[2] 물 분자'
  assert.equal(plain(file.content.document.blocks),body)
  assert.equal(documentBlocks(second).map(b=>b.text).join('\n'),body)
  assert.equal(run('list',{q:'물 분자'}).length,1)
  run('restore',{id:1,rev:2,version:1,requestId:'three'})
  assert.deepEqual(run('read',{key}),guest)
  run('restore',{id:1,rev:3,version:2,requestId:'four'})
  assert.deepEqual(run('get',{id:1}).content,file.content)
  assert.deepEqual(read().slice(0,2),[...first,second])
  assert.equal(read()[3].payload_sha256,second.payload_sha256)
  run('revoke',{id:1})
  assert.throws(()=>run('read',{key}))
  await copyDatabase(path+'/db',path+'/v2')
})
