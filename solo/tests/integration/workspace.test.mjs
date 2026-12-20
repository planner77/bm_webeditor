import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {site} from '../../server.mjs'
import {library} from '../../store.mjs'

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

test('I48-P01 workspace requires authenticated v2 with strict fields, no public or inspection access',async t=>{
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
      const result=await call(data,cookie)
      assert.equal(result.status,mode==='1'?403:200)
      if(mode==='0'){
        assert.deepEqual(await result.json(),{list:[],first:null,draftCount:0,model:null})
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
