import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {site} from './server.mjs'
import {library,token} from './store.mjs'
import {assist} from './ai.mjs'

const draft={title:'테스트',body:'합성 문서',tags:'a, b, a',parent:null}
function fixture(t){
  const dir=mkdtempSync(tmpdir()+'/solo-')
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return dir
}
test('hierarchy, tags, search, stale writes, trash and recovery',t=>{
  const db=library(fixture(t)+'/db')
  t.after(()=>db.close())
  const run=db.run
  const a=run('create',draft), b=run('create',{...draft,parent:a.id,title:'하위'})
  assert.equal(a.tags,'a, b')
  assert.equal(run('list',{q:'합성'}).length,2)
  assert.equal(run('list',{q:'하위'})[0].id,b.id)
  assert.throws(()=>run('save',{...a,parent:b.id}),{status:409})
  assert.throws(()=>run('trash',a),{status:409})
  assert.throws(()=>run('save',{...a,title:' '}),{status:400})
  const next=run('save',{...b,parent:null})
  assert.throws(()=>run('save',b),{status:409})
  run('trash',a)
  assert.throws(()=>run('share',a),{status:409})
  run('recover',a)
  assert.equal(run('get',a).trashed,0)
  assert.equal(run('get',next).parent,null)
})
test('restart, restore as new version, fixed public snapshot, rotation, revoke, trash',t=>{
  const file=fixture(t)+'/db'
  let db=library(file)
  const a=db.run('create',draft), key=db.run('share',a)
  const b=db.run('save',{...a,title:'수정',body:'비공개 초안'})
  db.close()
  db=library(file)
  t.after(()=>db.close())
  const publicDoc=db.run('read',key)
  assert.equal(publicDoc.body,draft.body)
  assert.deepEqual(Object.keys(publicDoc).sort(),['body','rev','title','updated'])
  assert.equal(db.run('version',{id:a.id,version:2}).body,b.body)
  const c=db.run('restore',{...b,version:1})
  assert.equal(c.rev,3)
  assert.equal(c.body,a.body)
  assert.equal(db.run('history',a).length,3)
  const other=db.run('share',c)
  assert.throws(()=>db.run('read',key),{status:404})
  db.run('revoke',c)
  assert.throws(()=>db.run('read',other),{status:404})
  const last=db.run('share',c)
  db.run('trash',c)
  assert.throws(()=>db.run('read',last),{status:404})
})
test('expired links',t=>{
  const db=library(':memory:')
  t.after(()=>db.close())
  const a=db.run('create',draft), key=db.run('share',a)
  t.mock.method(Date,'now',()=>key.expires)
  assert.throws(()=>db.run('read',key),{status:404})
})
async function listen(t,server){
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>new Promise(done=>server.close(done)))
  return 'http://127.0.0.1:'+server.address().port
}
test('owner password requires at least 12 characters before opening the database',async t=>{
  const origin='https://example.invalid'
  for(const password of [undefined,'','x'.repeat(11)]){
    assert.throws(()=>site({PUBLIC_ORIGIN:origin,OWNER_PASSWORD:password},()=>assert.fail('opened database')),
      /OWNER_PASSWORD 12자 이상/)
  }
  const password=token().slice(0,12)
  const base=await listen(t,site({PUBLIC_ORIGIN:origin,OWNER_PASSWORD:password,DATA_DIR:fixture(t)}))
  const response=await fetch(base+'/api',{method:'POST',headers:{origin,'content-type':'application/json'},
    body:JSON.stringify({op:'login',password})})
  assert.equal(response.status,200)
})
test('authentication, origin, cookie, share reader, no direct DB, logout',async t=>{
  const password=token(),origin='https://example.invalid'
  const base=await listen(t,site({PUBLIC_ORIGIN:origin,OWNER_PASSWORD:password,DATA_DIR:fixture(t)}))
  const call=(op,data={},cookie='',source=origin)=>fetch(base+'/api',{method:'POST',headers:{origin:source,cookie,'content-type':'application/json'},body:JSON.stringify({...data,op})})
  assert.equal((await fetch(base+'/data/solo.db')).status,404)
  for(const op of ['create','save','list','version','get','share','assist','revoke','trash','restore'])assert.equal((await call(op)).status,401)
  assert.equal((await call('login',{password:'wrong'})).status,401)
  const login=await call('login',{password})
  const set=login.headers.get('set-cookie')
  assert.match(set,/HttpOnly; SameSite=Strict;.*Secure/)
  const cookie=set.split(';')[0]
  assert.equal((await call('create',draft,cookie,'https://other.invalid')).status,403)
  const a=await (await call('create',draft,cookie)).json()
  const link=await (await call('share',a,cookie)).json()
  assert.equal((await (await call('read',link)).json()).title,draft.title)
  assert.equal((await call('logout',{},cookie)).status,200)
  assert.equal((await call('list',{},cookie)).status,401)
})
test('LLM opt-in, private network restriction, no redirects, local mock',async t=>{
  const input={prompt:'요약',body:'합성'}
  await assert.rejects(assist({},input),{status:503})
  const config={LLM_URL:'https://192.0.2.1',LLM_MODEL:'mock',LLM_KEY:token()}
  await assert.rejects(assist(config,input),{status:502})
  let captured
  const url=await listen(t,createServer(async(req,res)=>{
    if(req.url==='/redirect'){res.writeHead(302,{location:'/'});return res.end()}
    let s=''
    for await(const part of req)s+=part
    captured=[req.headers.authorization,JSON.parse(s)]
    res.end(JSON.stringify({choices:[{message:{content:'요약 결과'}}]}))
  }))
  await assert.rejects(assist({...config,LLM_URL:url+'/redirect'},input),{status:502})
  await assert.rejects(assist({...config,LLM_URL:url},{...input,documentContext:null}),{status:400})
  await assert.rejects(assist({...config,LLM_URL:url},{...input,includeSchema:'yes'}),{status:400})
  assert.equal(captured,undefined)
  assert.equal((await assist({...config,LLM_URL:url},input)).answer,'요약 결과')
  assert.equal(captured[0],'Bearer '+config.LLM_KEY)
  assert.deepEqual(JSON.parse(captured[1].messages[1].content),input)
})

test('online backup, no overwrite, restore invalidates every share',async t=>{
  const {copyDatabase}=await import('./backup.mjs')
  const dir=fixture(t)
  const db=library(dir+'/source')
  t.after(()=>db.close())
  const a=db.run('create',draft), link=db.run('share',a)
  await copyDatabase(dir+'/source',dir+'/backup')
  await assert.rejects(copyDatabase(dir+'/source',dir+'/backup'),{code:'EEXIST'})
  await copyDatabase(dir+'/backup',dir+'/restored',true)
  await assert.rejects(copyDatabase(dir+'/backup',dir+'/restored',true),{code:'EEXIST'})
  const copy=library(dir+'/restored')
  t.after(()=>copy.close())
  assert.equal(copy.run('get',a).title,draft.title)
  assert.throws(()=>copy.run('read',link),{status:404})
  assert.equal(db.run('read',link).title,draft.title)
})

test('storage selection and readiness never silently substitute SQLite',async t=>{
  const {openDatabase}=await import('./database.mjs')
  const {existsSync}=await import('node:fs')
  const folder=fixture(t)
  assert.throws(()=>openDatabase({DATA_DIR:folder,DB_DRIVER:'postgresql'}),/DB_DRIVER/)
  assert.throws(()=>openDatabase({DATA_DIR:folder,DB_DRIVER:''}),/DB_DRIVER/)
  assert.equal(existsSync(folder+'/solo.db'),false)
  const config={PUBLIC_ORIGIN:'https://example.invalid',OWNER_PASSWORD:token(),DATA_DIR:folder}
  const base=await listen(t,site(config))
  const response=await fetch(base+'/readyz')
  assert.equal(response.status,200)
  assert.deepEqual(await response.json(),{ready:true})
  const mock=()=>({
    ready:async()=>{throw Error('private database error')},
    run:async()=>({title:'async adapter'}),
    close:async()=>{}
  })
  const other=await listen(t,site(config,mock))
  const failed=await fetch(other+'/readyz')
  assert.equal(failed.status,503)
  assert.deepEqual(await failed.json(),{ready:false})
  const read=await fetch(other+'/api',{method:'POST',headers:{origin:config.PUBLIC_ORIGIN,'content-type':'application/json'},body:JSON.stringify({op:'read'})})
  assert.deepEqual(await read.json(),{title:'async adapter'})
})

test('document context is opt-in and bounded to active ancestors, title and tags',async()=>{
  const {documentPath,additionalContext,siteSchema}=await import('./context.mjs')
  const list=[
    {id:1,title:'공정',parent:null,body:'private'},
    {id:2,title:'설비',parent:1,shared:1,expires:123},
    {id:3,title:'다른 문서',parent:1},
    {id:4,title:'휴지통',parent:null,trashed:1}
  ]
  const doc={id:5,parent:2,title:'점검',tags:'일상',body:'draft'}
  const path=documentPath(doc,list)
  assert.deepEqual(path,{ancestors:['공정','설비'],title:'점검',tags:'일상'})
  assert.deepEqual(additionalContext(doc),{})
  assert.deepEqual(additionalContext({includeSchema:true}),{structure:siteSchema})
  assert.deepEqual(additionalContext({documentContext:{...path,hash:'secret',body:'private'}}),{document:path})
  for(const parent of [4,5,9])assert.equal(documentPath({...doc,parent},list),null)
  assert.throws(()=>additionalContext({documentContext:{...path,ancestors:Array(17).fill('a')}}))
  assert.throws(()=>additionalContext({includeSchema:'false'}))
  const {DatabaseSync}=await import('node:sqlite')
  const dir=mkdtempSync(tmpdir()+'/solo-schema-')
  try{
    const file=dir+'/solo.db'
    library(file).close()
    const db=new DatabaseSync(file,{readOnly:true})
    try{
      for(const [table,fields] of Object.entries({
        books:['id','parent','rev','trashed'],
        versions:['id','rev','title','body','tags','updated'],
        links:['id','rev','hash','expires']
      }))assert.deepEqual(db.prepare('SELECT name FROM pragma_table_info(?)').all(table).map(x=>x.name),fields)
    }finally{db.close()}
  }finally{rmSync(dir,{recursive:true,force:true})}
})
