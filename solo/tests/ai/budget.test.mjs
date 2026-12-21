import test from 'node:test'
import assert from 'node:assert/strict'
import {allowance,estimate,messagesFor,fits} from '../../budget.mjs'
import {profile,app,mock,settings,input,answer} from './mock.mjs'
import {markdownSelection} from '../../editor/selection.mjs'

const context={kind:'markdown',source:'draft',mode:'selection'}
const config=m=>settings({...profile,url:m.url,contextWindow:262144})
const count=(messages,tools)=>Buffer.byteLength(JSON.stringify({messages,tools}))+64+16*messages.length

test('AI04-01 B and 2B independent arithmetic, actual and missing usage',async t=>{
  assert.deepEqual(allowance(32768,4096,16000),{limit:16000,margin:1639,output:4096})
  assert.equal(allowance(2048,512,10000).limit,1280)
  const m=await mock(t),{post}=await app(t,{...config(m),AI_CONTEXT_MAX_TOKENS:'1024'})
  const empty=messagesFor({prompt:input.prompt,body:''})
  for(const diff of [-1,0,1]){
    const n=1024+diff
    assert.equal(fits(1024,1024+diff,1024),diff<=0)
    assert.equal(fits(1024,0,n),diff<=0)
    const body='a'.repeat(n-count(empty))
    const req={...input,body,context}
    m.reply=()=>({...answer(),usage:diff?undefined:{prompt_tokens:8,completion_tokens:3}})
    const result=await post(req,diff>0?413:200)
    if(diff>0)continue
    const wire=m.calls.at(-1)
    assert.equal(wire.max_tokens,4096)
    assert.equal(count(wire.messages),n)
    assert.deepEqual(result.usage,[{method:'utf8',estimated:n,input:diff?'UNKNOWN':8,output:diff?'UNKNOWN':3}])
  }
  assert.equal(m.calls.length,2)
  m.reply=(_,res)=>{res.writeHead(413);res.end()}
  await post(input,413)
  assert.equal(m.calls.length,3)
})
test('AI04-01 I3 replay cost includes definitions, assistant and results, no call beyond 2B',async t=>{
  const m=await mock(t)
  const req={...input,body:'x'.repeat(4500),context:{...context,schemaParts:['site','table']},retrieval:{documents:[],search:false}}
  const run=async cap=>{
    m.calls.length=0
    const {post}=await app(t,{...config(m),AI_CONTEXT_MAX_TOKENS:String(cap),AI_TOOLS_ENABLED:'true'})
    m.reply=()=>{
      const i=m.calls.length
      if(i===3)return answer()
      const fn=i===1?{name:'get_site_schema',arguments:'{}'}:{name:'get_document_schema',arguments:'{"part":"table"}'}
      return {choices:[{finish_reason:'tool_calls',message:{tool_calls:[{id:'c'+i,type:'function',function:fn}]}}]}
    }
    return post(req,cap===20000?200:413)
  }
  const {usage}=await run(20000)
  const costs=m.calls.map(c=>count(c.messages,c.tools))
  assert.deepEqual(usage.map(u=>u.estimated),costs)
  assert.equal(estimate(m.calls[1].messages,m.calls[1].tools),costs[1])
  const cap=Math.max(...costs)
  assert.ok(costs.reduce((a,b)=>a+b)>2*cap)
  await run(cap)
  assert.equal(m.calls.length,2)
})
test('AI04-02 CRLF mapping and explicit ordered surrounding text',async t=>{
  const source='A\r\nB\r\nC',field={value:'A\nB\nC',selectionStart:2,selectionEnd:4}
  assert.equal(markdownSelection(field,source).text,'B\r\n')
  assert.throws(()=>markdownSelection(field,'bad'))
  const m=await mock(t),{post}=await app(t,config(m))
  const excerpts=[{kind:'paragraph',text:'둘째'},{kind:'heading',text:'제목'}]
  await post({...input,context:{...context,excerpts}})
  assert.deepEqual(JSON.parse(m.calls[0].messages[1].content).excerpts,excerpts)
  for(const extra of [{excerpts:Array(9).fill(excerpts[0])},{excerpts,mode:'document'},
    {excerpts:[{...excerpts[0],link:'x'}]},{excerpts:[{kind:'table',text:'x'}]}])
    await post({...input,context:{...context,...extra}},400)
  assert.equal(m.calls.length,1)
})
test('AI04-03 independent character, HTTP and revision gates',async t=>{
  const m=await mock(t),{post}=await app(t,{...config(m),AI_CONTEXT_MAX_TOKENS:'200000'})
  for(const diff of [-1,0,1]){
    const status=diff>0?413:200
    await post({...input,body:'a'.repeat(60000+diff)},status)
    await post({...input,prompt:'a'.repeat(2000+diff)},status)
    await post({...input,body:'a'.repeat(59999+diff),context:{...context,excerpts:[{kind:'heading',text:'b'}]}},status)
    await post(JSON.stringify(input)+' '.repeat(3200000+diff-Buffer.byteLength(JSON.stringify(input))),status)
  }
  const {id,rev}=await post({op:'create',title:'t',body:'sample',tags:'',parent:null})
  await post({...input,base:{id,rev:rev+1}},409)
  assert.equal(m.calls.length,8)
  m.reply=async()=>{
    await post({op:'save',title:'t',body:'changed',tags:'',parent:null,id,rev})
    return answer()
  }
  await post({...input,base:{id,rev}},409)
  assert.equal(m.calls.length,9)
})
