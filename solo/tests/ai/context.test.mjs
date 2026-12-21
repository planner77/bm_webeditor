import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {describe} from '../../describe.mjs'
import schema from '../../document/schema/bm-v1.schema.json' with {type:'json'}
import {limits,validateFile} from '../../document/model/index.mjs'
import {plain} from '../../document/views/index.mjs'
import {material,documentPath} from '../../context.mjs'
import {input,app,profile,settings,mock} from './mock.mjs'

const fixture=name=>JSON.parse(readFileSync(new URL('../'+name+'.json',import.meta.url)))
const context={kind:'markdown',source:'draft',mode:'document'}
const options={schema:true,path:true}
const metadata={ancestors:Array(16).fill('a'.repeat(180)),title:'t'.repeat(180),tags:'x'.repeat(500)}
const parts=['site','document','table','asset']

test('AI02-01 legacy API and strict extension, disabled policy before dispatch',async t=>{
  const m=await mock(t),env=settings({...profile,url:m.url})
  const {post}=await app(t,env)
  const legacy={op:'assist',body:'x',prompt:'q'}
  await post(legacy)
  await post({...legacy,protocolVersion:2})
  await post({...input,context})
  for(const d of [{...legacy,context},{...legacy,profileId:'a'},{...legacy,aiVersion:1},
    {...input,includeSchema:false},{...input,documentContext:metadata},{...input,context:null},
    ...[{schemaVersion:2},{metadata:{...metadata,hidden:1}},{schemaParts:['site','site']},{mode:'unknown'},
      {source:'live'},{kind:'html'},{schemaParts:['__proto__']},{schemaParts:[['table']]}].map(o=>({...input,context:{...context,...o}})),
    JSON.stringify({...input,context}).replace('"draft"','"draft","source":"saved"')])await post(d,400)
  for(const d of [{aiVersion:0},{protocolVersion:1},{aiVersion:'1'}])await post({...input,...d},422)
  const limited=await app(t,{...env,AI_CONTEXT_SCHEMA:'false',AI_CONTEXT_DOCUMENT_PATH:'false'})
  for(const d of [{...input,context:{...context,metadata}},{...input,context:{...context,schemaParts:parts}},
    {...legacy,includeSchema:true},{...legacy,documentContext:metadata}])await limited.post(d,400)
  assert.equal(m.calls.length,3)
})

test('AI02-02 independent v1 shapes and semantic checks, original Markdown and rich text',()=>{
  const d=describe(schema,limits)
  assert.deepEqual(d.table.required.cell,['id','col','rowspan','colspan','blocks'])
  assert.deepEqual(d.document.required.heading,['type','id','content','level'])
  assert.deepEqual(d.asset.required.attachment,['type','id','assetId','alt'])
  assert.match(d.document.rules,/task.*checked/)
  assert.match(d.table.rules,/중첩·누락.*50000/)
  assert.match(d.asset.rules,/원본 파일/)
  for(const mutate of [s=>delete s.cell.properties.col,s=>s.heading.properties.level.type='string',s=>s.document.properties.schemaVersion.const=2]){
    const copy=structuredClone(schema)
    mutate(copy.$defs)
    assert.throws(()=>describe(copy,limits),/review/)
  }
  for(const body of [...fixture('codec/originals'),fixture('model/m2').content.source]){
    assert.equal(material({...input,body,context},options).body,body)
  }
  const r1=fixture('model/r1'),copy=structuredClone(r1)
  validateFile(r1)
  const text=plain(r1.content.document.blocks)
  assert.match(text,/항목/)
  assert.doesNotMatch(text,/https:|assetId|sha256/)
  assert.deepEqual(r1,copy)
})

test('AI02-03 64 projections equal wire data, exact nested boundaries',async t=>{
  const m=await mock(t),{post}=await app(t,settings({...profile,url:m.url}))
  for(const kind of ['markdown','rich'])for(const path of [true,false])for(let mask=0;mask<16;mask++){
    const schemaParts=parts.filter((_,i)=>mask&(1<<i))
    const request={...input,context:{...context,kind,schemaParts,...path?{metadata}:{}}}
    await post(request)
    const sent=JSON.parse(m.calls.at(-1).messages[1].content)
    assert.deepEqual(sent,material(request,options))
    assert.equal(!!sent.document,path)
    assert.equal(!!sent.structure,!!(mask&1))
    assert.deepEqual(Object.keys(sent.descriptions??{}),schemaParts.filter(p=>p!=='site'))
    assert.doesNotMatch(JSON.stringify(sent),/CREATE TABLE|payload_sha256|LLM_KEY|https:|data:/)
  }
  for(const patch of [{ancestors:Array(17).fill('')},{ancestors:['x'.repeat(181)]},{tags:'x'.repeat(501)},{title:'x'.repeat(181)}])
    await post({...input,context:{...context,metadata:{...metadata,...patch}}},400)
  assert.equal(m.calls.length,64)
  for(const list of [[],[{id:2,parent:1}],[{id:2,parent:null,trashed:1}]])assert.equal(documentPath({id:1,parent:2},list),null)
})
