// Runs from solo/ on the host or via stdin in an isolated image. Synthetic DB only.
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve,dirname,join} from 'node:path'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
const [mode,path,fixture,modulePath]=process.argv.slice(2)

const sql=new DatabaseSync(path,{readOnly:true})
if(sql.prepare('PRAGMA user_version').get().user_version!==(mode==='legacy'?0:1))process.exit(42)
sql.close()
const {library}=await import(pathToFileURL(resolve(modulePath||'store.mjs')))
const db=library(path)
const visitor=key=>db.run('read',{key})
const revoked=key=>assert.throws(()=>visitor(key),{status:404})
const key='synthetic-visitor'
try{
  assert.ok(db.ready())
  assert.equal(db.run('list',{}).length>=3,true)
  assert.equal(db.run('history',{id:1}).length,2)
  const old=db.run('version',{id:1,version:1})
  assert.equal(old.body,'\uFEFF복귀 e\u0301 🙂\r\n')
  assert.equal(db.run('get',{id:1}).body,'새 본문\r\n')
  revoked('expired')
  revoked('trashed')
  if(['legacy','before','write'].includes(mode)){
    assert.equal(visitor(key).body,old.body)
    const now=Date.now
    try{
      Date.now=()=>4102444799999
      assert.equal(visitor(key).rev,1)
      Date.now=()=>4102444800000
      revoked(key)
    }finally{Date.now=now}
  }else revoked(key)
  if(mode==='disaster'){
    const link=db.run('share',{id:1,rev:2})
    assert.equal(visitor(link.key).rev,2)
    db.run('revoke',{id:1})
    revoked(link.key)
    revoked(key)
  }
  if(mode==='write'||mode==='replay'){
    const doc=JSON.parse(readFileSync(fixture)).content.document
    doc.blocks=doc.blocks.filter(b=>!['image','attachment','tableRef'].includes(b.type))
    const create={protocolVersion:2,requestId:'rich-1',parent:null,title:'서식',tags:'',
      content:{kind:'rich',document:doc}}
    const saved=db.run('create',create)
    assert.equal(saved.id,4)
    assert.equal(saved.rev,1)
    assert.deepEqual(saved.content,create.content)
    const keys=join(dirname(path),'synthetic.keys')
    if(mode==='write'){
      db.run('revoke',{id:1})
      const link=db.run('share',{id:2,rev:1})
      db.run('save',{id:2,rev:1,title:'이동',tags:'',parent:null})
      db.run('trash',{id:2,rev:2})
      db.run('recover',{id:2,rev:2})
      revoked(link.key)
      db.run('trash',{id:1,rev:2})
      db.run('recover',{id:1,rev:2})
      const live=db.run('share',{id:1,rev:2})
      writeFileSync(keys,JSON.stringify([link.key,live.key]),{flag:'wx',mode:0o600})
    }
    const [removed,live]=JSON.parse(readFileSync(keys))
    revoked(removed)
    assert.equal(visitor(live).body,'새 본문\r\n')
    assert.equal(db.run('get',{id:2}).parent,null)
    assert.deepEqual(db.run('get',{id:4,protocolVersion:2}).content,create.content)
    assert.deepEqual(db.run('create',create),saved)
    revoked(key)
  }
}finally{db.close()}
