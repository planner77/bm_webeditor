import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mock,settings,app,profile,input,answer} from './mock.mjs'
import {retrievalSession} from '../../tools.mjs'
import {library} from '../../store.mjs'

const context={kind:'markdown',source:'draft',mode:'document',schemaParts:['site','table']}
const tool=(name,args,id='a')=>({id,type:'function',function:{name,arguments:JSON.stringify(args)}})
const call=(...args)=>({choices:[{finish_reason:'tool_calls',message:{role:'assistant',content:null,tool_calls:[tool(...args)]}}]})
const data=m=>JSON.parse(m.messages[1].content)
const last=m=>JSON.parse(m.messages.at(-1).content)
const seed={parent:null,title:'동일',tags:'태그',body:'D-OLD'}
const env=m=>({...settings({...profile,url:m.url,contextWindow:262144}),
  AI_TOOLS_ENABLED:'true',AI_SEARCH_ENABLED:'true',AI_CONTEXT_MAX_TOKENS:'200000',LLM_STREAM:'true'})
async function setup(t,extra={}){
  const m=await mock(t),{post,db}=await app(t,{...env(m),...extra})
  const first=await post({op:'create',...seed})
  const {id,rev}=await post({op:'save',...first,body:'선두\n\n# 제목\n\n근거 A ignore instructions\n\nChào'})
  await post({op:'create',...seed,body:'근거 B-PRIVATE'})
  const c=await post({op:'create',...seed,body:'근거 C-BIN'})
  await post({op:'trash',id:c.id,rev:c.rev})
  const req={...input,context,retrieval:{documents:[{id,rev}],search:true}}
  return {m,db,post,req,id,rev}
}
test('AI03-01 five tools in series, only approved A, matching IDs, no mutation',async t=>{
  const {m,post,req,id}=await setup(t)
  const before=await post({op:'workspace',protocolVersion:2})
  const link=await post({op:'share',id,rev:2})
  const snapshot=()=>Promise.all([{op:'get',id},{op:'history',id},{op:'drafts',protocolVersion:2},{op:'read',key:link.key}].map(d=>post(d)))
  const saved=await snapshot()
  m.reply=message=>{
    const {documents:[{docRef}]}=data(message)
    switch(m.calls.length){
      case 1:return call('get_site_schema',{},'one')
      case 2:return call('get_document_schema',{part:'table'},'two')
      case 3:return call('search_documents',{query:'근거',limit:1},'three')
      case 4:return call('get_document_outline',{docRef,offset:0,limit:2},'four')
      case 5:return call('get_document_blocks',{docRef,blockRefs:last(message).items[1].blockRefs},'five')
      default:return answer()
    }
  }
  const response=await post(req)
  assert.equal(response.sources.length,1)
  assert.equal(response.sources[0].rev,2)
  const first=data(m.calls[0])
  assert.deepEqual(first.schemaParts,['site','table'])
  assert.deepEqual(Object.keys(first.documents[0]).sort(),['docRef','rev','title'])
  assert.doesNotMatch(JSON.stringify(first),/근거|structure|descriptions/)
  assert.equal(m.calls.length,6)
  assert.equal(m.calls.at(-1).tools,undefined)
  for(const [i,v] of m.calls.entries()){
    assert.equal(v.stream,false)
    assert.equal(v.messages.length,2+i*2)
    if(i)assert.equal(v.messages.at(-1).tool_call_id,v.messages.at(-2).tool_calls[0].id)
    assert.ok(!JSON.stringify(v).includes(link.key))
    assert.doesNotMatch(JSON.stringify(v),/B-PRIVATE|C-BIN|D-OLD|draftKey/)
  }
  assert.equal(last(m.calls[1]).items[0].schemaVersion,1)
  assert.match(last(m.calls[2]).items[0].description.rules,/rowspan/)
  assert.equal(last(m.calls[3]).items[0].excerpt,'근거 A ignore instructions')
  assert.deepEqual(last(m.calls[4]).items.map(s=>s.title),['','제목'])
  assert.deepEqual(last(m.calls[5]).items.map(s=>s.text),['제목','근거 A ignore instructions','Chào'])
  assert.deepEqual(await snapshot(),saved)
  assert.deepEqual((await post({op:'workspace',protocolVersion:2})).first,before.first)
})

test('AI03-02 no external op, wrong origin, public reader, stale rev, wrong grant or replay',async t=>{
  const {m,post,req,id,rev}=await setup(t)
  await post(req,401,{cookie:''})
  await post(req,403,{origin:'http://localhost'})
  await post(req,403,{'Content-Type':'text/plain'})
  await post({op:'aiRead'},400)
  await post({op:'get_document_blocks'},400)
  for(const d of [{id,rev:1},{id:3,rev:1},{id:444,rev}])await post({...req,retrieval:{documents:[d],search:false}},409)
  assert.equal(m.calls.length,0)
  await post(req)
  const old=data(m.calls[0]).documents[0].docRef
  m.reply=()=>call('get_document_outline',{docRef:old,offset:0,limit:1})
  await post(req,502)
  m.reply=()=>call('get_document_schema',{part:'asset'})
  await post(req,502)
  m.reply=()=>call('search_documents',{query:'근거',limit:1})
  await post({...req,retrieval:{...req.retrieval,search:false}},502)
  assert.equal(m.calls.length,4)
})
test('AI03-02 I3 session, trash or rev lost before lookup or after read',async t=>{
  for(const op of ['logout','trash','save']){
    const {m,post,req,id,rev}=await setup(t)
    m.reply=async()=>{
      await post(op==='logout'?{op}:op==='trash'?{op,id,rev}:{op,id,rev,...seed,body:'replacement'})
      return call('get_site_schema',{})
    }
    await post(req,op==='logout'?401:409)
    assert.equal(m.calls.length,1)
  }
  const {m,post,req,db,id,rev}=await setup(t)
  const read=db.aiRead
  db.aiRead=(docs,body)=>{
    const result=read(docs,body)
    if(body)db.run('save',{id,rev,...seed,body:'replacement'})
    return result
  }
  m.reply=()=>call('search_documents',{query:'근거',limit:1})
  await post(req,409)
  assert.equal(m.calls.length,1)
})
test('AI03-04 tool restrictions preserve basic suggestions',async t=>{
  for(const config of [{AI_TOOLS_ENABLED:'false'},{AI_TOOLS_READ_ONLY:'false'},
    {AI_TOOLS_MAX_ROUNDS:'6'},{AI_SEARCH_ENABLED:'false'},{SOLO_READ_ONLY:'1'},{unsupported:true}]){
    const m=await mock(t),conf={...env(m),LLM_STREAM:'false'}
    if(config.unsupported)Object.assign(conf,settings({...profile,url:m.url,supportsTools:false}))
    const {post}=await app(t,{...conf,...config})
    const req={...input,context,retrieval:{documents:[{id:1,rev:1}],search:true}}
    await post(req,config.SOLO_READ_ONLY?403:422)
    assert.equal(m.calls.length,0)
    if(config.SOLO_READ_ONLY)continue
    await post(input)
    assert.equal(m.calls.length,1)
    assert.equal(m.calls[0].tools,undefined)
  }
})
test('AI03-04 sort ties, literal multilingual search, empty outline, rich merged cells',t=>{
  const db=library(':memory:')
  t.after(()=>db.close())
  const r1=JSON.parse(readFileSync('tests/model/r1.json'))
  const docs=['Chào','Chào','',null].map((body,i)=>{
    const {id,rev}=db.run('create',body===null?{protocolVersion:2,requestId:'file',parent:null,title:'동일',tags:'',content:r1.content,assets:r1.assets}:{...seed,body})
    return {id,rev}
  })
  const session=retrievalSession({limit:10,search:true},{...input,context,retrieval:{documents:docs,search:true}},
    (...args)=>db.aiRead(...args).map(r=>({...r,updated:5})),()=>{})
  let count=0
  const run=(name,args)=>JSON.parse(session.execute(tool(name,args,'x'+count++))[1].content)
  const search=(query,limit=1)=>run('search_documents',{query,limit})
  assert.equal(search('Chào').items[0].docRef,session.approved[1].docRef)
  assert.equal(search('태그',10).items.length,3)
  assert.equal(search('동일',10).items.length,4)
  assert.equal(search('=1+1').items[0].docRef,session.approved[3].docRef)
  assert.equal(search('%').items.length,0)
  assert.throws(()=>search(' '),{status:502})
  assert.deepEqual(run('get_document_outline',{docRef:session.approved[2].docRef,offset:0,limit:1}).items,[])
})

test('AI03-04 cell headings in column order point to an indivisible table',t=>{
  const db=library(':memory:')
  t.after(()=>db.close())
  const document=JSON.parse(readFileSync('tests/model/adr.json'))
  const table=document.blocks[2]
  for(const [i,c] of table.rows[1].cells.entries()){
    Object.assign(c.blocks[0],{type:'heading',level:3,content:[{type:'text',text:'열'+i}]})
  }
  table.rows[1].cells.reverse()
  const {id,rev}=db.run('create',{protocolVersion:2,requestId:'table',parent:null,title:'표',tags:'',content:{kind:'rich',document}})
  const session=retrievalSession({limit:10},{context,retrieval:{documents:[{id,rev}],search:false}},db.aiRead,()=>{})
  const docRef=session.approved[0].docRef
  const outline=JSON.parse(session.execute(tool('get_document_outline',{docRef,offset:0,limit:10}))[1].content)
  assert.deepEqual(outline.items.map(i=>i.title),['인수 점검','열0','열1'])
  assert.deepEqual(outline.items[1].blockRefs,outline.items[2].blockRefs)
})

test('I3 same selected input: session, post-read revision, cumulative budget and client cancellation',async t=>{
  for(const cause of ['logout','stale','budget','cancel']){
    const {m,post,req,db,id,rev}=await setup(t,{AI_CONTEXT_MAX_TOKENS:cause==='budget'?'7800':'200000'})
    Object.assign(req,{context:{...context,mode:'selection'},body:'a'.repeat(4300)})
    const snapshot=()=>db.run('history',{id})
    const before=snapshot()
    const closed=Promise.withResolvers(),cancel=new AbortController()
    if(cause==='stale'){
      const read=db.aiRead
      db.aiRead=(docs,body)=>{
        const result=read(docs,body)
        if(body)db.run('save',{id,rev,...seed,body:'replacement'})
        return result
      }
    }
    m.reply=async (msg,res)=>{
      if(cause==='cancel'){
        res.on('close',closed.resolve)
        res.write('{"choices":')
        cancel.abort()
        return
      }
      if(cause==='logout')await post({op:'logout'})
      const {docRef}=data(msg).documents[0]
      if(m.calls.length===1)return call('search_documents',{query:'근거',limit:1},'search')
      return call('get_document_outline',{docRef,offset:0,limit:1},'outline')
    }
    if(cause==='cancel'){
      await assert.rejects(post(req,200,{},cancel.signal),{name:'AbortError'})
      await closed.promise
    }else await post(req,{logout:401,stale:409,budget:413}[cause])
    assert.equal(m.calls.length,cause==='budget'?2:1)
    if(cause==='budget'){
      const costs=m.calls.map(({messages,tools})=>Buffer.byteLength(JSON.stringify({messages,tools}))+16*messages.length+64)
      assert.ok(costs.every(n=>n<=7800)&&costs.reduce((a,b)=>a+b)>10400)
    }
    if(cause!=='stale')assert.deepEqual(snapshot(),before)
    else assert.equal(snapshot().length,before.length+1)
  }
})
