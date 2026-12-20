import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openDatabase} from '../../database.mjs'
import {connect} from '../../schema.mjs'

test('V12 inspection never creates a missing directory or file and refuses ambiguous modes',t=>{
  const path=mkdtempSync(join(tmpdir(),'solo-check-'))
  t.after(()=>rmSync(path,{recursive:true,force:true}))
  for(const mode of ['1','','true','on']){
    const folder=join(path,'absent')
    assert.throws(()=>openDatabase({DATA_DIR:folder,SOLO_READ_ONLY:mode}))
    assert.ok(!existsSync(folder))
  }
  assert.throws(()=>openDatabase({DATA_DIR:path,SOLO_READ_ONLY:'1'}))
  assert.deepEqual(readdirSync(path),[])
})

test('V12 on a writable directory both service and SQLite independently forbid writes',t=>{
  const path=mkdtempSync(join(tmpdir(),'solo-check-'))
  t.after(()=>rmSync(path,{recursive:true,force:true}))
  const config={DATA_DIR:path}
  const input={title:'one',parent:null,body:'abc\r\n',tags:''}
  const live=openDatabase(config)
  live.run('create',input)
  live.close()
  const file=join(path,'solo.db'),before=readFileSync(file)
  const db=openDatabase({...config,SOLO_READ_ONLY:'1'})
  try{
    assert.equal(db.run('get',{id:1}).body,input.body)
    for(const op of ['create','save','share','revoke','recover','trash','restore','claim','draft','discard'])
      assert.throws(()=>db.run(op,{protocolVersion:2}),{status:403})
    assert.throws(()=>db.run('create',input),{status:403})
  }finally{db.close()}
  const direct=connect(file,true)
  try{
    assert.equal(direct.prepare('PRAGMA query_only').get().query_only,1)
    direct.exec('PRAGMA query_only=OFF')
    assert.throws(()=>direct.exec('DELETE FROM links'),{errcode:8})
  }finally{direct.close()}
  assert.deepEqual(readFileSync(file),before)
  assert.deepEqual(readdirSync(path),['solo.db'])
})

test('V12 inspection rejects WAL headers and adjacent journals before SQLite opens them',t=>{
  const path=mkdtempSync(join(tmpdir(),'solo-check-'))
  t.after(()=>rmSync(path,{recursive:true,force:true}))
  openDatabase({DATA_DIR:path}).close()
  const file=join(path,'solo.db')
  const snapshot=()=>readdirSync(path).sort().map(name=>[name,readFileSync(join(path,name)),statSync(join(path,name),{bigint:true}).ctimeNs])
  const refuse=()=>{
    const before=snapshot()
    assert.throws(()=>connect(file,true),/저장소 무결성 오류/)
    assert.throws(()=>openDatabase({DATA_DIR:path,SOLO_READ_ONLY:'1'}),{status:503})
    assert.deepEqual(snapshot(),before)
  }
  for(const suffix of ['-journal','-wal','-shm']){
    writeFileSync(file+suffix,'unchanged')
    refuse()
    rmSync(file+suffix)
  }
  const live=connect(file)
  assert.equal(live.prepare('PRAGMA journal_mode=WAL').get().journal_mode,'wal')
  live.close()
  assert.deepEqual(readdirSync(path),['solo.db'])
  assert.deepEqual([...readFileSync(file).subarray(18,20)],[2,2])
  refuse()
})
