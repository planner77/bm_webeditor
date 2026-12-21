import test from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
import {library} from '../../store.mjs'
import {createMcpAdapter,protocolVersion} from '../../hosts/mcp.mjs'

const binding={host:'synthetic-host-a',user:'synthetic-user-a',session:'synthetic-session-a'}
const other={host:'synthetic-host-b',user:'synthetic-user-b',session:'synthetic-session-b'}
const marker='synthetic-unreleased-credential'
const selections=(doc,search=true)=>({context:{kind:'markdown',schemaParts:['site','table','document','asset']},
  retrieval:{documents:[doc],search}})
const request=(id,method,params)=>JSON.stringify({jsonrpc:'2.0',id,method,params})
const initParams={protocolVersion,capabilities:{},clientInfo:{name:'fixture',version:'1'}}
const tool=(id,name,args)=>request(id,'tools/call',{name,arguments:args})
const result=response=>JSON.parse(response.result.content[0].text)

async function initialize(grant,principal=binding,params=initParams){
  const dispatch=(...args)=>grant.dispatch(request(...args),principal)
  const reply=await dispatch(1,'initialize',params)
  assert.deepEqual(reply,{jsonrpc:'2.0',id:1,result:{
    protocolVersion,capabilities:{tools:{listChanged:false}},serverInfo:{name:'bm-webeditor',version:'0.1.0'}
  }})
  assert.equal(await dispatch(undefined,'notifications/initialized'),null)
  return dispatch
}

function setup(t,options={}){
  const db=library(':memory:')
  t.after(()=>db.close())
  const create=title=>db.run('create',{op:'create',title,parent:null,tags:'',
    body:'# '+title+'\n\n합성 검색 문단'})
  const first=create('첫째 합성'),second=create('둘째 합성')
  const docs=new Map([[binding.host,{principal:binding,id:first.id}],[other.host,{principal:other,id:second.id}]])
  const audit=[],reads=[],authorizations=[]
  const adapter=createMcpAdapter({
    enabled:true,approvedHosts:[binding.host,other.host],policy:{search:true},
    authorize(p,scope){
      authorizations.push({p,scope})
      const entry=docs.get(p.host)
      return !!entry&&Object.keys(p).every(key=>p[key]===entry.principal[key])&&
        scope.retrieval.documents.every(d=>d.id===entry.id)
    },
    read(documents,body,p){
      reads.push({documents,body,p})
      return db.aiRead(documents,body)
    },
    audit:event=>audit.push(event),...options
  })
  const grant=(principal=binding,scope=selections({id:first.id,rev:first.rev}),signal)=>{
    const grant=adapter.open(principal,scope,{signal})
    t.after(grant.revoke)
    return grant
  }
  return {adapter,audit,reads,authorizations,db,first,second,docs,grant}
}

test('AI08 MCP is opt-in and delegates access to a current authenticated grant',async t=>{
  const {grant,first,second}=setup(t)
  const selection=selections({id:first.id,rev:first.rev})
  assert.throws(()=>createMcpAdapter().open(binding,selection),{status:403})
  assert.throws(()=>grant({...binding,host:'unknown'}),{status:403})
  assert.throws(()=>grant({...binding,user:'unknown'}),{status:403})
  assert.throws(()=>grant(other),{status:403})
  assert.throws(()=>grant(binding,selections({id:second.id,rev:second.rev})),{status:403})
  const transport=grant()
  assert.equal((await transport.dispatch(request(1,'tools/list'),binding)).error.code,-32003)
  assert.equal((await transport.dispatch(request(2,'initialize',initParams),other)).error.code,-32001)
  assert.equal((await transport.dispatch(request(2,'initialize',initParams),{...binding,session:'unrelated'})).error.code,-32001)
  assert.equal((await transport.dispatch(request(2,'initialize',initParams),{...binding,user:'unknown'})).error.code,-32001)
  assert.equal((await transport.dispatch(request(2,'initialize',initParams),binding)).result.protocolVersion,protocolVersion)
  assert.equal((await transport.dispatch(request(3,'tools/list'),binding)).error.code,-32003)
  await transport.dispatch(request(undefined,'notifications/initialized'),binding)
  assert.equal((await transport.dispatch(request(4,'tools/list'),binding)).result.tools.length,5)
})

test('AI08 MCP uses protocol negotiation, isolated refs and the shared read-only tools',async t=>{
  const {grant,second,db,audit}=setup(t)
  const a=grant(),b=grant(other,selections({id:second.id,rev:second.rev}))
  const [dispatchA,dispatchB]=await Promise.all([
    initialize(a,binding,{...initParams,protocolVersion:'2000-01-01'}),
    initialize(b,other)
  ])
  const [listA,listB]=await Promise.all([dispatchA(2,'tools/list'),dispatchB(2,'tools/list')])
  assert.deepEqual(listA.result.tools.map(tool=>tool.name).toSorted(),[
    'get_document_blocks','get_document_outline','get_document_schema','get_site_schema','search_documents'
  ])
  assert.ok(listA.result.tools.every(tool=>tool.annotations.readOnlyHint&&tool.inputSchema.type==='object'))
  const refsA=listA.result._meta['bm-webeditor/documents']
  const refsB=listB.result._meta['bm-webeditor/documents']
  assert.deepEqual(Object.keys(refsA[0]).toSorted(),['docRef','rev','title'])
  assert.equal(refsA[0].title,'첫째 합성')
  assert.equal(refsB[0].title,'둘째 합성')
  assert.notEqual(refsA[0].docRef,refsB[0].docRef)
  const refA=refsA[0].docRef
  refsA[0].docRef=marker
  listA.result.tools[0].name=marker
  const [outline,foreign]=await Promise.all([
    a.dispatch(tool(3,'get_document_outline',{docRef:refA,offset:0,limit:1}),binding),
    b.dispatch(tool(3,'get_document_outline',{docRef:refA,offset:0,limit:1}),other)
  ])
  assert.equal(foreign.result.isError,true)
  const {blockRefs}=result(outline).items[0]
  const blocks=await a.dispatch(tool(4,'get_document_blocks',{docRef:refA,blockRefs}),binding)
  assert.equal(blocks.result.isError,false)
  assert.deepEqual(result(blocks).items.map(block=>block.text),['첫째 합성','합성 검색 문단'])
  assert.equal((await dispatchA(5,'tools/list')).result._meta['bm-webeditor/documents'][0].docRef,refA)
  assert.equal((await dispatchA(6,'tools/call',{name:'save',arguments:{body:marker}})).error.code,-32602)
  const hits=result(await a.dispatch(tool(7,'search_documents',{query:'검색',limit:10}),binding))
  assert.equal(hits.items.length,1)
  assert.equal(hits.items[0].docRef,refA)
  assert.equal(result(await a.dispatch(tool(8,'get_document_schema',{part:'table'}),binding)).items[0].part,'table')
  assert.equal(result(await a.dispatch(tool(9,'get_site_schema',{}),binding)).items[0].part,'site')
  assert.equal(db.run('list',{op:'list'}).length,2)
  assert.ok(db.run('list',{op:'list'}).every(doc=>doc.rev===1))
  assert.ok(audit.length>0)
  assert.ok(audit.every(event=>Object.keys(event).toSorted().join()==='operation,outcome'))
  assert.doesNotMatch(JSON.stringify(audit),/synthetic|첫째|둘째|문단/)
})

test('AI08 rejects malformed RPC, unnegotiated methods, replay and per-grant budget overflow',async t=>{
  const {grant,reads}=setup(t,{maxCalls:1})
  const g=grant()
  const dispatch=await initialize(g)
  const methods=['resources/list','prompts/list','arbitrary']
  for(let i=0;i<methods.length;i++)assert.equal((await dispatch(i+2,methods[i])).error.code,-32601)
  for(const malformed of [
    '[{}]','{"jsonrpc":"2.0","id":null,"method":"ping"}',
    '{"jsonrpc":"2.0","id":8,"method":"ping","session":"forged"}',
    JSON.stringify('x'.repeat(16384))
  ])assert.equal((await g.dispatch(malformed,binding)).error.code,-32600)
  assert.equal((await g.dispatch('{"method":"ping","method":"tools/list"}',binding)).error.code,-32700)
  assert.equal((await dispatch(5,'tools/call',{name:'get_site_schema',arguments:[]})).error.code,-32602)
  assert.equal((await dispatch(6,'tools/call',{name:'get_site_schema',arguments:{}})).result.isError,false)
  const count=reads.length
  assert.equal((await dispatch(6,'tools/call',{name:'get_site_schema',arguments:{}})).error.code,-32600)
  assert.equal((await dispatch(7,'tools/call',{name:'get_document_schema',arguments:{part:'table'}})).error.code,-32002)
  assert.equal(reads.length,count)
})

test('AI08 exposes historical tools only under an explicit immutable revision grant',async t=>{
  const {first,db,grant}=setup(t)
  db.run('save',{op:'save',id:first.id,rev:1,title:'둘째 버전',parent:null,tags:'',body:'# 새 합성'})
  const selected={id:first.id,rev:2}
  const ordinary=await initialize(grant(binding,selections(selected,false)))
  assert.ok(!(await ordinary(2,'tools/list')).result.tools.some(tool=>tool.name==='get_document_version'))
  const scope=selections({...selected,version:1},false)
  assert.throws(()=>grant(binding,scope),{status:403})
  scope.retrieval.extended=true
  const g=grant(binding,scope)
  scope.retrieval.documents[0].version=2
  const dispatch=await initialize(g)
  const list=(await dispatch(2,'tools/list')).result
  assert.ok(list.tools.some(tool=>tool.name==='compare_versions'))
  assert.ok(!list.tools.some(tool=>tool.name==='search_documents'))
  const [{docRef,rev,past}]=list._meta['bm-webeditor/documents']
  assert.deepEqual({rev,past},{rev:2,past:1})
  const old=await g.dispatch(tool(3,'get_document_version',{docRef,version:1,offset:0,limit:1}),binding)
  assert.equal(result(old).items[0].text,'첫째 합성')
  const unknown=await g.dispatch(tool(4,'get_document_version',{docRef,version:3,offset:0,limit:1}),binding)
  assert.equal(unknown.result.isError,true)
})

test('AI08 related and image retrieval require search permission and explicit dependent consent',async t=>{
  const {grant,first,authorizations,reads}=setup(t)
  const scope=selections({id:first.id,rev:first.rev})
  for(const flags of [
    {related:true},{extended:true,search:false,related:true},{extended:true,images:true},
    {extended:true,related:'true'},{extended:true,related:true,images:'true'}
  ])assert.throws(()=>grant(binding,{...scope,retrieval:{...scope.retrieval,...flags}}),{status:403})
  assert.equal(authorizations.length,0)
  Object.assign(scope.retrieval,{extended:true,related:true,images:true})
  const disabled=setup(t,{policy:{search:false}})
  assert.throws(()=>disabled.grant(binding,scope),{status:403})
  assert.equal(disabled.authorizations.length,0)
  const g=grant(binding,scope)
  scope.retrieval.images=false
  assert.equal(authorizations[0].scope.retrieval.images,true)
  assert.ok(Object.isFrozen(authorizations[0].scope.retrieval))
  assert.equal(reads.length,0)
  const dispatch=await initialize(g)
  const list=(await dispatch(2,'tools/list')).result
  assert.ok(list.tools.some(tool=>tool.name==='get_related_documents'))
  const [{docRef}]=list._meta['bm-webeditor/documents']
  const reply=result(await g.dispatch(tool(3,'get_related_documents',{query:'합성 검색 문단',limit:3}),binding))
  assert.ok(reply.items.length>0)
  assert.ok(reply.items.every(item=>item.docRef===docRef))
  assert.doesNotMatch(JSON.stringify(reply),/둘째 합성/)
})

test('AI08 cancellation, expiry, logout, stale revisions and explicit revoke block further reads',async t=>{
  const {grant,first,docs,audit,reads,db}=setup(t)
  const controller=new AbortController()
  const g=grant(binding,undefined,controller.signal)
  const dispatch=await initialize(g)
  let count=reads.length
  let pending=dispatch(2,'tools/call',{name:'get_site_schema'})
  assert.equal((await dispatch(3,'tools/call',{name:'get_document_schema',arguments:{part:'table'}})).error.code,-32002)
  assert.equal(await dispatch(undefined,'notifications/cancelled',{requestId:2,reason:marker}),null)
  assert.equal(await pending,null)
  assert.equal(reads.length,count)
  const requestController=new AbortController()
  pending=g.dispatch(tool(4,'get_site_schema',{}),binding,{signal:requestController.signal})
  requestController.abort()
  assert.equal(await pending,null)
  assert.equal(reads.length,count)
  assert.ok((await dispatch(5,'tools/list')).result.tools.length)
  db.run('save',{op:'save',id:first.id,rev:first.rev,title:first.title,parent:null,tags:'',body:'# 새 합성'})
  assert.equal((await dispatch(6,'tools/call',{name:'get_site_schema'})).error.code,-32001)
  count=reads.length
  controller.abort()
  assert.equal((await dispatch(7,'tools/list')).error.code,-32001)
  assert.equal(reads.length,count)
  const recovered=grant(binding,selections({id:first.id,rev:first.rev+1}))
  const again=await initialize(recovered)
  docs.delete(binding.host)
  count=reads.length
  assert.equal((await again(2,'tools/list')).error.code,-32001)
  recovered.revoke()
  assert.equal(reads.length,count)
  assert.doesNotMatch(JSON.stringify(audit),new RegExp(marker))

  const timed=setup(t,{ttlMs:10,maxGrants:1})
  const sleeping=timed.grant()
  assert.throws(()=>timed.grant(),{status:403})
  await sleep(25)
  assert.equal((await sleeping.dispatch(request(1,'initialize',initParams),binding)).error.code,-32001)
  const replacement=timed.grant()
  replacement.revoke()
  assert.equal((await replacement.dispatch(request(1,'initialize',initParams),binding)).error.code,-32001)
  assert.equal(timed.reads.length,0)
})
