import test from 'node:test'
import assert from 'node:assert/strict'
import {profiles,published} from '../../profiles.mjs'
import {assist,suggest} from '../../ai.mjs'
import {profile,input,mock,answer,settings,app} from './mock.mjs'

test('AI01-01 single, forced off, strict profile fields and options',()=>{
  const url='https://model.invalid',p={...profile,url}
  const one=settings(p),legacy={LLM_MODEL:'a',LLM_URL:url}
  for(const config of [legacy,{...legacy,LLM_KEY:'sample'}])assert.equal(profiles(config).defaultProfileId,'legacy')
  const list=Array.from({length:9},(_,i)=>({...p,label:'L'+i,id:'m'+i}))
  assert.equal(profiles(settings(...list.slice(0,8))).models.length,8)
  for(const bad of [{},{LLM_ENABLED:'true'},{LLM_MODEL:'m'},{...legacy,LLM_ENABLED:'false'},
    {...one,...legacy},settings(...list),settings(p,p),settings(p,{...p,id:'b'}),
    {...one,LLM_DEFAULT_PROFILE:'b'},{...one,LLM_PROFILES:'[{"id":"a",'+JSON.stringify(p).slice(1)+']'},
    ...[{keySlot:9},{keySlot:1},{keySlot:0},{id:'A'},{label:'x\nX'},{label:'c'.repeat(61)},
      {supportsTools:'false'},{url:'http://example.invalid'},{url:'https://user@example.invalid'},
      {contextWindow:2047},{contextWindow:1048577},{contextWindow:4096},{unknown:1}].map(v=>settings({...p,...v})),
    ...[{LLM_TIMEOUT_MS:'999'},{LLM_TIMEOUT_MS:'180001'},{LLM_TEMPERATURE:'2.1'},{LLM_PROVIDER:'cloud'},
      {LLM_MAX_OUTPUT_TOKENS:'0'},{LLM_MAX_OUTPUT_TOKENS:'32769'},{LLM_STREAM:'1'}].map(v=>({...one,...v}))])
    assert.equal(profiles(bad),null)
  for(const opts of [{LLM_TIMEOUT_MS:'1000',LLM_TEMPERATURE:'0',LLM_MAX_OUTPUT_TOKENS:'1'},
    {LLM_TIMEOUT_MS:'180000',LLM_TEMPERATURE:'2',LLM_MAX_OUTPUT_TOKENS:'32768'}])
    assert.ok(profiles({...settings({...p,contextWindow:1048576}),...opts}))
})

test('AI01-02/04 only selected endpoint, owner and key slot, no fallback',async t=>{
  const a=await mock(t),b=await mock(t)
  const config={...settings({...profile,url:a.url,keySlot:1},{...profile,id:'b',label:'검토',url:b.url,keySlot:8,supportsStream:false}),
    LLM_KEY_1:'marker-one',LLM_KEY_8:'marker-eight',LLM_STREAM:'true'}
  const {post}=await app(t,config)
  const status={op:'status',protocolVersion:2}
  for(const op of ['workspace','status']){
    const value=await post({...status,op})
    assert.deepEqual(value.profiles,published(profiles(config),true).profiles)
    assert.doesNotMatch(JSON.stringify(value),/marker|127\.0|sample-a/)
  }
  for(const d of [{profileId:'bad'},{url:a.url},{profileId:null}])await post({...input,...d},d.profileId==='bad'?422:400)
  const select={...input,profileId:'b'}
  assert.equal((await post(select)).answer,'정상')
  assert.equal(b.calls[0].auth,'Bearer marker-eight')
  assert.equal(b.calls[0].stream,false)
  b.reply=(_,res)=>{res.writeHead(302,{location:a.url});res.end('marker-eight')}
  assert.doesNotMatch(JSON.stringify(await post(select,502)),/marker|127\.0/)
  assert.equal(a.calls.length,0)
  assert.equal(b.calls.length,2)
  a.reply=(_,res)=>{res.writeHead(401);res.end()}
  await post(input,502)
  assert.equal(a.calls[0].auth,'Bearer marker-one')
  await post({op:'logout'})
  await post(status,401)
  await post(select,401)
  const inspection=await app(t,{...config,SOLO_READ_ONLY:'1'})
  assert.equal((await inspection.post(status)).profiles,undefined)
  await inspection.post(input,403)
  assert.equal(a.calls.length,1)
})

test('AI01-03 exact bytes/chars, errors, split SSE, timeout and cancellation',async t=>{
  const m=await mock(t),env={...settings({...profile,url:m.url}),LLM_TIMEOUT_MS:'1000'}
  for(const status of [401,429,500]){
    m.reply=(_,r)=>{r.writeHead(status);r.end()}
    await assert.rejects(assist(env,input),{status:502})
  }
  for(const n of [499999,500000,500001]){
    m.reply=()=>answer('a'.repeat(n))
    if(n>500000)await assert.rejects(assist(env,input),{status:502})
    else assert.equal((await assist(env,input)).answer.length,n)
  }
  for(const n of [1999999,2000000,2000001]){
    m.reply=(_,r)=>{r.end(JSON.stringify(answer('x')).padEnd(n))}
    if(n>2000000)await assert.rejects(assist(env,input),{status:502})
    else assert.equal((await assist(env,input)).answer,'x')
  }
  const chunk='data: '+JSON.stringify({choices:[{delta:{content:'한글'}}]})+'\n\n'
  const stream={...env,LLM_STREAM:'true'}
  for(const s of ['{',chunk,chunk+'data: [DONE]\n\n'+chunk]){
    m.reply=(_,r)=>{r.end(s)}
    await assert.rejects(assist(stream,input),{status:502})
  }
  m.reply=(_,r)=>{for(const byte of Buffer.from(chunk+'data: [DONE]\n\n'))r.write(Buffer.from([byte]));r.end()}
  assert.equal((await assist(stream,input)).answer,'한글')
  assert.equal(m.calls.at(-1).stream,true)
  m.reply=(_,r)=>{r.write(chunk)}
  await assert.rejects(assist(stream,input),{status:504})
  await assert.rejects(suggest(profiles(stream),input,{cancel:AbortSignal.timeout(50)}),{status:504})
})

test('AI01-02 no reflected credentials or mixed error envelopes in 200 JSON or SSE',async t=>{
  const m=await mock(t)
  const env={...settings({...profile,url:m.url,keySlot:1}),LLM_KEY_1:'synthetic-reflected-key'}
  for(const stream of [false,true]){
    const {post}=await app(t,{...env,LLM_STREAM:String(stream)})
    for(const content of [m.url,env.LLM_KEY_1,'mixed']){
      m.reply=(_,r)=>{
        const error=content==='mixed'?{message:'unexpected'}:undefined
        if(!stream)return {...answer(content),error}
        for(const part of [content.slice(0,3),content.slice(3)]){
          r.write('data: '+JSON.stringify({choices:[{delta:{content:part}}],error})+'\n\n')
        }
        r.end('data: [DONE]\n\n')
      }
      const result=await post(input,502)
      assert.doesNotMatch(JSON.stringify(result),/127\.0|synthetic|unexpected/)
    }
  }
})
