import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {shortDate,characterCount} from '../../editor/labels.mjs'
import {site} from '../../server.mjs'
import {library} from '../../store.mjs'

test('I48-P01 first render keeps local Korean date, day period and character counts',()=>{
  for(const year of [1969,1970,1999,2000,2008,2026,2099,2100]){
    for(const hour of [0,1,9,11,12,13,21,23]){
      for(const [month,day,minute] of [[0,1,0],[1,29,9],[11,31,59]]){
        const d=new Date(year,month,day,hour,minute)
        assert.equal(shortDate(d.getTime()),d.toLocaleString('ko-KR',{dateStyle:'short',timeStyle:'short'}))
      }
    }
  }
  for(const length of [0,1,999,1000,1001,1099,10000,100000,500000,999999,1000000]){
    for(const language of ['ko','ko-KR','en-US','fr-FR']){
      const native=language==='fr-FR'||length>=1000000
      assert.equal(characterCount(length,language),native?length.toLocaleString():length.toLocaleString(language))
    }
  }
})

test('I48-P01 workspace opens first live document only, counts pending drafts and keeps search separate',t=>{
  const db=library(':memory:')
  t.after(()=>db.close())
  const run=(op,args={})=>db.run(op,{protocolVersion:2,...args})
  assert.deepEqual(run('workspace'),{list:[],first:null,draftCount:0})
  const source='단독 본문\r\n'+'plain paragraph 123\n'.repeat(5000)
  const doc={parent:null,title:'root',tags:'mark',content:{kind:'markdown',source}}
  run('create',{...doc,requestId:'create'})
  const child={...doc,parent:1,title:'child',content:{kind:'markdown',source:'second'}}
  run('create',{...child,requestId:'child'})
  run('trash',{id:2,rev:1})
  const ticket={draftKey:'doc_1',session:'private-session',seq:1}
  run('draft',{ticket,baseRev:1,change:{...doc,title:'DRAFT-ONLY'}})
  const snapshot=run('workspace')
  assert.deepEqual(snapshot.list,run('list',{q:''}))
  assert.deepEqual(snapshot.first,run('get',{id:1}))
  assert.equal(snapshot.first.content.source,source)
  assert.equal(snapshot.draftCount,1)
  assert.equal(run('list',{q:'단독 본문'}).length,1)
  assert.equal(run('list',{q:'DRAFT-ONLY'}).length,0)
  assert.doesNotMatch(JSON.stringify(snapshot),/DRAFT-ONLY|private-session/)
  assert.doesNotMatch(JSON.stringify(snapshot.list),/단독 본문|second/)
  run('discard',{ticket})
  run('trash',{id:1,rev:1})
  assert.equal(run('workspace').first,null)
  assert.equal(run('workspace').draftCount,0)
})

test('I48-P01 workspace and sync require authenticated v2 with strict fields, no public or inspection access',async t=>{
  const path=mkdtempSync(join(tmpdir(),'solo-workspace-'))
  t.after(()=>rmSync(path,{recursive:true,force:true}))
  const origin='http://127.0.0.1:8310',password='synthetic-only-password'
  for(const mode of ['0','1']){
    const server=site({PUBLIC_ORIGIN:origin,OWNER_PASSWORD:password,DATA_DIR:path,SOLO_READ_ONLY:mode})
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    try{
      const url='http://127.0.0.1:'+server.address().port
      const call=(data,cookie='')=>fetch(url+'/api',{method:'POST',body:JSON.stringify(data),
        headers:{'Content-Type':'application/json',origin,cookie}})
      const data={op:'workspace',protocolVersion:2}
      assert.equal((await call(data)).status,401)
      const login=await call({op:'login',password})
      const cookie=login.headers.get('set-cookie').split(';')[0]
      assert.equal((await call({op:'workspace'},cookie)).status,400)
      assert.equal((await call({...data,id:1},cookie)).status,400)
      const change={op:'sync',protocolVersion:2,id:1,baseRev:1,requestId:'update',
        title:'saved',parent:null,tags:'',content:{kind:'markdown',source:'body-only\r\n'}}
      assert.equal((await call(change)).status,401)
      assert.equal((await call({...change,protocolVersion:undefined},cookie)).status,400)
      assert.equal((await call({...change,q:'unexpected'},cookie)).status,400)
      if(mode==='1')assert.equal((await call(change,cookie)).status,403)
      const result=await call(data,cookie)
      assert.equal(result.status,mode==='1'?403:200)
      if(mode==='0'){
        assert.deepEqual(await result.json(),{list:[],first:null,draftCount:0,model:null})
        const {id,...create}=change
        assert.equal((await call({...create,op:'create',requestId:'create',baseRev:0},cookie)).status,200)
        const saved=await call(change,cookie)
        assert.equal(saved.status,200)
        const receipt=await saved.json()
        assert.equal(receipt.saved.rev,2)
        assert.deepEqual(receipt.saved.content,change.content)
        assert.equal(receipt.list[0].rev,2)
        assert.doesNotMatch(JSON.stringify(receipt.list),/body-only/)
        assert.deepEqual(await (await call({...change,op:'save'},cookie)).json(),receipt.saved)
        assert.equal((await call({...change,title:'different'},cookie)).status,409)
        assert.equal((await call({...change,requestId:'stale'},cookie)).status,409)
        assert.equal((await call({...change,op:'save',baseRev:2,requestId:'other',title:'newer'},cookie)).status,200)
        const retry=await (await call(change,cookie)).json()
        assert.deepEqual(retry.saved,receipt.saved)
        assert.equal(retry.list[0].title,'newer')
        assert.equal(retry.list[0].rev,3)
        assert.equal((await (await call({op:'history',id,protocolVersion:2},cookie)).json()).length,3)
        for(const [encoding,expected] of [['gzip','gzip'],['gzip;q=0, identity',null],['identity',null]]){
          const js=await fetch(url+'/app.js',{headers:{'accept-encoding':encoding}})
          assert.equal(js.headers.get('content-encoding'),expected)
          assert.equal(js.headers.get('cache-control'),'no-store')
          assert.deepEqual(Buffer.from(await js.arrayBuffer()),readFileSync('dist/app.js'))
        }
      }
    }finally{
      server.close()
      await once(server,'close')
    }
  }
})

test('I48-P01 sync returns the committed receipt if list fails and never replays a write itself',async t=>{
  const origin='http://127.0.0.1:8310',password='synthetic-only-password'
  const calls=[]
  const server=site({PUBLIC_ORIGIN:origin,OWNER_PASSWORD:password},()=>({
    async run(op,data){
      calls.push([op,data.op])
      if(op==='list')throw Error('private diagnostic')
      return {id:1,rev:2}
    },
    close(){}
  }))
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const call=(data,cookie='')=>fetch('http://127.0.0.1:'+server.address().port+'/api',{
    method:'POST',body:JSON.stringify(data),headers:{'Content-Type':'application/json',origin,cookie}})
  const login=await call({op:'login',password})
  const result=await call({op:'sync',protocolVersion:2,id:1,baseRev:1,requestId:'update',
    title:'saved',parent:null,tags:'',content:{kind:'markdown',source:'test'}},
    login.headers.get('set-cookie').split(';')[0])
  assert.equal(result.status,200)
  assert.deepEqual(await result.json(),{saved:{id:1,rev:2},list:null})
  assert.deepEqual(calls,[['save','save'],['list','list']])
})
