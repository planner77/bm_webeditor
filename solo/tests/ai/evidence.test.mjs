import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {app,mock,settings,profile,input,answer} from './mock.mjs'
import {retrievalSession,openEvidence} from '../../tools.mjs'
import {library} from '../../store.mjs'

let sequence=0
const call=(name,args)=>({id:'call'+(++sequence),type:'function',function:{name,arguments:JSON.stringify(args)}})
const result=(session,...args)=>JSON.parse(session.execute(call(...args))[1].content)
const row={title:'동명',parent:null,tags:'',body:'# 전\n\n기록'}
function fixture(t){
  const db=library(':memory:')
  t.after(()=>db.close())
  const previous=db.run('create',row)
  const {id,rev}=db.run('save',{...previous,body:'# 후\n\n기록1\n\n기록2\n\n|A|B|\n|---|---|\n|x|y|'})
  const child=db.run('create',{...row,parent:id})
  db.run('create',{...row,body:'기록 SECRET'})
  const documents=[{id,rev,version:1},{id:child.id,rev:1}]
  const session=retrievalSession({limit:10,search:true},{retrieval:{extended:true,documents,search:true}},db.aiRead,()=>{})
  return {db,documents,session,docRef:session.approved[0].docRef}
}

test('AI06-01 approved tree, literal pages, explicit previous version and table shape',t=>{
  const {session:s,docRef}=fixture(t)
  const page={offset:0,limit:2}
  assert.equal(result(s,'get_document_tree',page).items[1].parent,docRef)
  const q={query:'기록',limit:1}
  const p=[0,1,2,3].map(offset=>result(s,'search_documents',{...q,offset}))
  assert.deepEqual(p.map(r=>r.items[0]?.excerpt),['기록','기록1','기록2',undefined])
  assert.equal(p[0].truncated,true)
  assert.doesNotMatch(JSON.stringify(p),/SECRET/)
  const doc={docRef,...page}
  const prev=result(s,'get_document_version',{...doc,version:1})
  assert.deepEqual(prev.items.map(i=>i.text),['전','기록'])
  assert.throws(()=>result(s,'get_document_version',{...doc,version:3}),{status:502})
  const diff=result(s,'compare_versions',doc)
  assert.deepEqual(diff.items.map(i=>[i.before.text,i.after.text]),[['전','후'],['기록','기록1']])
  const table=result(s,'get_table_schema',doc).items[0]
  assert.deepEqual([table.columns,table.rows,table.merges],[2,2,0])
  assert.throws(()=>result(s,'compare_versions',{...doc,docRef:s.approved[1].docRef}),{status:502})
})

test('AI06-04 rich comparison and merged table, access invalidated by restore',t=>{
  const db=library(':memory:')
  t.after(()=>db.close())
  const document=JSON.parse(readFileSync('tests/model/adr.json'))
  const data={protocolVersion:2,requestId:'create',title:'서식',parent:null,tags:'',content:{kind:'rich',document}}
  const {id}=db.run('create',data)
  document.blocks[0].content=[{type:'text',text:'변경'}]
  db.run('save',{...data,requestId:'mod',id,baseRev:1})
  const s=retrievalSession({limit:10},{retrieval:{extended:true,documents:[{id,rev:2,version:1}],search:false}},db.aiRead,()=>{})
  const page={docRef:s.approved[0].docRef,offset:0,limit:5}
  assert.equal(result(s,'compare_versions',page).items[0].after.text,'변경')
  const table=result(s,'get_table_schema',page).items[0]
  assert.equal(table.columns,2)
  assert.ok(table.merges>0)
  db.run('restore',{protocolVersion:2,id,baseRev:2,version:1,requestId:'back'})
  assert.throws(()=>s.current(),{status:409})
})

test('AI06-02/03 session-bound evidence, fabricated target, revocation, trash, revision and no evidence',async t=>{
  const model=await mock(t)
  const {post,login}=await app(t,{...settings({...profile,url:model.url}),AI_TOOLS_ENABLED:'true'})
  const first=await post({op:'create',...row})
  const {id,rev}=await post({...first,op:'save',body:'바뀜'})
  const request={...input,retrieval:{documents:[{id,rev,version:1}],extended:true,search:false}}
  const open=ref=>({op:'evidence',protocolVersion:2,ref})
  const fake='[허위 출처](https://example.invalid)'
  model.reply=()=>answer(fake)
  assert.deepEqual((await post(request)).evidence,[])
  await post(open('made-up'),403)
  for(const version of [0,2,3,'1'])await post({...request,retrieval:{...request.retrieval,documents:[{id,rev,version}]}},400)
  model.reply=({messages})=>{
    if(messages.length>2||!JSON.parse(messages[1].content).documents)return answer(fake)
    const docRef=JSON.parse(messages[1].content).documents[0].docRef
    return {choices:[{message:{tool_calls:[call('get_document_version',{docRef,version:1,offset:1,limit:1})]},finish_reason:'tool_calls'}]}
  }
  async function issue(){
    const {evidence}=await post(request)
    assert.equal(evidence.length,1)
    return open(evidence[0].ref)
  }
  const read=await issue()
  assert.deepEqual(await post(read),{title:'동명',rev:1,order:1,heading:'전',text:'기록'})
  await post(read,401,{cookie:''})
  await post(read,403,{origin:'https://example.invalid'})
  await post({...input})
  await post(read,403)
  const other=await issue()
  await post({op:'logout'})
  await login()
  await post(other,403)
  const pinned=await issue()
  await post({op:'trash',id,rev})
  await post(pinned,403)
  await post({op:'recover',id,rev})
  await post(pinned,403)
  const last=await issue()
  await post({op:'restore',id,rev,version:1})
  await post(last,409)
})

test('AI07 tool requires scoped permission, image captions opt-in, stale versions denied',t=>{
  const db=library(':memory:')
  t.after(()=>db.close())
  const {content,assets}=JSON.parse(readFileSync('tests/model/r1.json'))
  const list=content.document.blocks
  const image=list.splice(list.findIndex(b=>b.type==='image'),1)[0]
  list.splice(1,0,image,{type:'heading',id:'unrelated',level:2,content:[{type:'text',text:'이후'}]})
  const {id,rev}=db.run('create',{protocolVersion:2,requestId:'img',parent:null,title:'생산',tags:'',content,assets})
  db.run('create',{...row,body:'설비 SECRET'})
  const grant={documents:[{id,rev}],extended:true,search:true,related:true}
  const open=extra=>retrievalSession({limit:10,search:true},{retrieval:{...grant,...extra}},db.aiRead,()=>{})
  const args={query:'설비',limit:10}
  for(const bad of [{search:false},{extended:false},{related:false,images:true}])assert.throws(()=>open(bad))
  assert.throws(()=>result(open({related:false}),'get_related_documents',args))
  assert.deepEqual(result(open(),'get_related_documents',args).items,[])
  const s=open({images:true})
  const found=result(s,'get_related_documents',args)
  assert.equal(found.items.length,1)
  assert.match(found.items[0].excerpt,/설비/)
  assert.doesNotMatch(JSON.stringify(found),/SECRET|image\/|assetId|a1"|sha256/)
  const [{pin,order}]=s.summary().evidence
  assert.equal(order,1)
  assert.equal(openEvidence(db.aiRead,pin,order).heading,'항목\n')
  assert.match(openEvidence(db.aiRead,pin,order).text,/설비/)
  db.run('trash',{id,rev,protocolVersion:2})
  assert.throws(()=>result(s,'get_related_documents',{query:'도면',limit:1}),{status:409})
})

test('AI06 label, title, tags and historical source retain their own scope',t=>{
  const db=library(':memory:')
  t.after(()=>db.close())
  const old=db.run('create',{...row,title:'옛 이름',tags:'검사'})
  const {id,rev}=db.run('save',{...old,title:'새 이름',tags:'검사'})
  const s=retrievalSession({limit:10,search:true},{retrieval:{extended:true,documents:[{id,rev,version:1}],search:true}},db.aiRead,()=>{})
  const {docRef}=s.approved[0]
  result(s,'get_document_version',{docRef,version:1,offset:0,limit:1})
  assert.deepEqual(s.summary().sources.map(d=>[d.title,d.rev]),[['옛 이름',1]])
  for(const query of ['이름','검사'])result(s,'search_documents',{query,offset:0,limit:1})
  assert.deepEqual(s.summary().evidence.map(({pin,order})=>openEvidence(db.aiRead,pin,order).text),['전','새 이름','검사'])
})

test('AI06 omitted evidence is disclosed when the response exceeds 50 references',t=>{
  const db=library(':memory:')
  t.after(()=>db.close())
  const {id,rev}=db.run('create',{...row,body:'근거\n\n'.repeat(51)})
  const s=retrievalSession({limit:10},{retrieval:{extended:true,documents:[{id,rev}],search:false}},db.aiRead,()=>{})
  result(s,'get_document_outline',{docRef:s.approved[0].docRef,offset:0,limit:10})
  assert.equal(s.summary().evidence.length,50)
  assert.equal(s.summary().truncated,true)
})
