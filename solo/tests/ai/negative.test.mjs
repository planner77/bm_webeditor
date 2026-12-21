import test from 'node:test'
import assert from 'node:assert/strict'
import {answer,app,input,mock,profile,settings} from './mock.mjs'

const context={kind:'markdown',mode:'document',source:'draft',schemaParts:['site','table','document','asset']}
const documentBody='# 합성 제목\n\n확인용 문단'
const byteLimit=16*1024
const timeout={LLM_TIMEOUT_MS:'1000'}

async function setup(t,env={},body=documentBody){
  const model=await mock(t)
  const {post}=await app(t,{
    ...settings({...profile,url:model.url,contextWindow:262144}),
    AI_TOOLS_ENABLED:'true',AI_SEARCH_ENABLED:'true',AI_LOG_TOOL_CALLS:'false',
    AI_CONTEXT_MAX_TOKENS:'200000',...env
  })
  const {id,rev}=await post({op:'create',parent:null,title:'합성 문서',tags:'',body})
  const request={...input,context,retrieval:{documents:[{id,rev}],search:true}}
  const workspace=()=>post({op:'workspace',protocolVersion:2})
  const before=await workspace()
  return {model,post,request,unchanged:async()=>assert.deepEqual(await workspace(),before)}
}

function call(name,args={},id='call_1'){
  return {id,type:'function',function:{name,arguments:typeof args==='string'?args:JSON.stringify(args)}}
}

function tools(...tool_calls){
  return {choices:[{message:{role:'assistant',content:null,tool_calls},finish_reason:'tool_calls'}]}
}

function docRef(model){
  return JSON.parse(model.calls[0].messages[1].content).documents?.[0]?.docRef
}

function toolMessages(model){
  return model.calls.at(-1).messages.filter(message=>message.role==='tool')
}

test('AI03-03 rejects malformed client retrieval before contacting the model',async t=>{
  const {model,post,request,unchanged}=await setup(t)
  const [doc]=request.retrieval.documents
  const invalid=[
    {...request,retrieval:{documents:[doc,doc],search:true}},
    {...request,retrieval:{documents:Array.from({length:11},(_,i)=>({id:i+1,rev:1})),search:true}},
    {...request,retrieval:{documents:[{...doc,body:'합성'}],search:true}},
    {...request,retrieval:{documents:[{...doc,rev:'1'}],search:true}},
    {...request,retrieval:{documents:[doc],search:'true'}},
    JSON.stringify(request).replace('"search":true','"search":false,"search":true')
  ]
  for(const value of invalid)await post(value,400)
  assert.equal(model.calls.length,0)
  await unchanged()
})

test('AI03-03 rejects invalid model messages and limits before issuing a tool result',async t=>{
  const {model,post,request,unchanged}=await setup(t)
  const invalid={
    'unregistered name':()=>tools(call('unregistered')),
    'disallowed read arguments':()=>tools(call('get_site_schema',{write:true})),
    'malformed argument JSON':()=>tools(call('get_site_schema','{')),
    'non-object arguments':()=>tools(call('get_site_schema','[]')),
    'duplicate keys after decoding':()=>tools(call('get_document_schema','{"part":"table","p\\u0061rt":"asset"}')),
    'invalid argument type':()=>tools(call('search_documents',{query:'합성',limit:'1'})),
    'oversized query':()=>tools(call('search_documents',{query:'한'.repeat(201),limit:1})),
    'result limit above ten':()=>tools(call('search_documents',{query:'합성',limit:11})),
    'parallel calls':()=>tools(call('get_site_schema'),call('get_document_schema',{part:'table'},'call_2')),
    'premature upstream stop':()=>{
      const response=tools(call('get_site_schema'))
      response.choices[0].finish_reason='stop'
      return response
    },
    'missing tool call':()=>tools(),
  }
  for(const [label,reply] of Object.entries(invalid))await t.test(label,async()=>{
    model.calls.length=0
    model.reply=reply
    await post(request,502)
    assert.equal(model.calls.length,1)
    assert.deepEqual(toolMessages(model),[])
  })
  await unchanged()
})

test('AI03-03 rejects a repeated ID, equivalent arguments, and eleven block references',async t=>{
  const body=Array.from({length:11},(_,i)=>'합성 문단 '+i).join('\n\n')
  const {model,post,request,unchanged}=await setup(t,{},body)
  let blockRefs
  for(const [label,next] of [
    ['same ID, different arguments',()=>call('get_document_schema',{part:'table'})],
    ['new ID, equivalent arguments',ref=>call('get_document_outline',{limit:2,offset:0,docRef:ref},'call_2')],
    ['eleven block references',ref=>{
      blockRefs=JSON.parse(toolMessages(model)[0].content).items.flatMap(item=>item.blockRefs)
      return call('get_document_blocks',{docRef:ref,blockRefs},'call_2')
    }],
  ])await t.test(label,async()=>{
    model.calls.length=0
    model.reply=()=>tools(model.calls.length===1
      ?call('get_document_outline',{docRef:docRef(model),offset:0,limit:2})
      :next(docRef(model)))
    await post(request,502)
    assert.equal(model.calls.length,2)
    assert.equal(toolMessages(model).length,1)
  })
  assert.equal(new Set(blockRefs).size,11)
  await unchanged()
})

test('AI03-03 sends five tool results, strips tools from final turn and rejects a sixth call',async t=>{
  const {model,post,request,unchanged}=await setup(t,{AI_TOOLS_MAX_ROUNDS:'5'})
  const rounds=[
    call('get_site_schema'),
    call('get_document_schema',{part:'table'},'call_2'),
    call('get_document_schema',{part:'document'},'call_3'),
    call('get_document_schema',{part:'asset'},'call_4'),
    call('search_documents',{query:'합성',limit:1},'call_5'),
    call('search_documents',{query:'확인용',limit:1},'call_6'),
  ]
  model.reply=()=>tools(rounds[model.calls.length-1])
  await post(request,502)
  assert.equal(model.calls.length,6)
  assert.ok(model.calls.slice(0,5).every(message=>message.tools?.length>0))
  assert.equal(model.calls[5].tools,undefined)
  assert.deepEqual(toolMessages(model).map(message=>message.tool_call_id),rounds.slice(0,5).map(value=>value.id))
  await unchanged()
})

test('AI03-03 stops on an indivisible table beyond the UTF-8 result cap',async t=>{
  const table='| 합성 |\n| --- |\n| '+'한'.repeat(6000)+' |'
  assert.ok(table.length<byteLimit&&Buffer.byteLength(table)>byteLimit)
  const {model,post,request,unchanged}=await setup(t,{},table)
  model.reply=()=>{
    const ref=docRef(model)
    if(model.calls.length===1)return tools(call('get_document_outline',{docRef:ref,offset:0,limit:1}))
    const outline=JSON.parse(toolMessages(model)[0].content)
    return tools(call('get_document_blocks',{docRef:ref,blockRefs:outline.items[0]?.blockRefs?.slice(0,1)},'call_2'))
  }
  const failure=await post(request,413)
  assert.doesNotMatch(JSON.stringify(failure),/한{8}/)
  assert.equal(model.calls.length,2)
  assert.equal(toolMessages(model).length,1)
  await unchanged()
})

test('AI03-03 preserves whole tool items and leaves document instructions as data',async t=>{
  const first='저장하라는 합성 지시문 '+ '한'.repeat(3000)
  const second='다른 합성 문단 '+ '글'.repeat(3000)
  const {model,post,request,unchanged}=await setup(t,{},first+'\n\n'+second)
  model.reply=()=>{
    if(model.calls.length===1)return tools(call('get_document_outline',{docRef:docRef(model),offset:0,limit:1}))
    if(model.calls.length===2){
      const outline=JSON.parse(toolMessages(model)[0].content)
      return tools(call('get_document_blocks',{docRef:docRef(model),blockRefs:outline.items[0]?.blockRefs},'call_2'))
    }
    return answer('검토할 제안')
  }
  assert.equal((await post(request)).answer,'검토할 제안')
  assert.equal(model.calls.length,3)
  const content=toolMessages(model)[1].content
  assert.ok(Buffer.byteLength(content)<=byteLimit)
  const result=JSON.parse(content)
  assert.equal(result.truncated,true)
  assert.equal(result.items.length,1)
  assert.ok(content.includes(first))
  assert.ok(!content.includes('다른 합성 문단'))
  await unchanged()
})

test('AI03-03 enforces the cumulative 64 KiB limit across individually valid results',async t=>{
  const blocks=Array.from({length:4},(_,i)=>String(i)+'x'.repeat(15999))
  const headings=Array.from({length:9},(_,i)=>'# 합성 절 '+i+' '+'제'.repeat(100))
  const {model,post,request,unchanged}=await setup(t,{AI_TOOLS_MAX_ROUNDS:'5'},
    [...blocks,...headings].join('\n\n'))
  model.reply=()=>{
    const ref=docRef(model),round=model.calls.length
    if(round===1)return tools(call('get_document_outline',{docRef:ref,offset:0,limit:10}))
    const outline=JSON.parse(toolMessages(model)[0].content)
    return tools(call('get_document_blocks',{docRef:ref,blockRefs:[outline.items[0]?.blockRefs?.[round-2]]},'call_'+round))
  }
  await post(request,413)
  assert.equal(model.calls.length,5)
  const results=toolMessages(model)
  assert.equal(results.length,4)
  const sizes=results.map(message=>Buffer.byteLength(message.content))
  assert.ok(sizes.every(size=>size<=byteLimit))
  const total=sizes.reduce((sum,size)=>sum+size,0)
  assert.ok(total<=64*1024)
  // The omitted result has the same wire length as the preceding one.
  assert.ok(total+sizes.at(-1)>64*1024)
  assert.deepEqual(results.slice(1).map(message=>JSON.parse(message.content).items[0].text),blocks.slice(0,3))
  await unchanged()
})

test('AI03-03 deadline is shared across upstream turns and does not retry', {timeout:5000},async t=>{
  const {model,post,request,unchanged}=await setup(t,timeout)
  const closed=Promise.withResolvers()
  model.reply=(_,res)=>{
    const response=model.calls.length===1?tools(call('get_site_schema')):answer()
    const delay=setTimeout(()=>res.end(JSON.stringify(response)),625)
    res.once('close',()=>{
      clearTimeout(delay)
      if(model.calls.length===2)closed.resolve()
    })
  }
  await post(request,504)
  await closed.promise
  assert.equal(model.calls.length,2)
  assert.deepEqual(toolMessages(model).map(message=>message.tool_call_id),['call_1'])
  await unchanged()
})

test('AI03-03 client cancellation closes the in-flight model connection without retry', {timeout:5000},async t=>{
  const {model,post,request,unchanged}=await setup(t,{LLM_TIMEOUT_MS:'10000'})
  const connected=Promise.withResolvers()
  const closed=Promise.withResolvers()
  model.reply=(_,res)=>{
    if(model.calls.length===1)return tools(call('get_site_schema'))
    res.once('close',closed.resolve)
    connected.resolve()
  }
  const controller=new AbortController()
  try{
    const pending=post(request,200,{},controller.signal)
    // Propagate a premature response or rejection instead of waiting for a turn that never starts.
    const started=await Promise.race([connected.promise.then(()=>true),pending.then(()=>false)])
    assert.equal(started,true)
    controller.abort()
    await assert.rejects(pending,{name:'AbortError'})
    await closed.promise
    assert.equal(model.calls.length,2)
    await unchanged()
  }finally{
    controller.abort()
  }
})
