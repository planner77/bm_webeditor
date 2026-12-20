import {requireSQLite} from './database.mjs'
import {DatabaseSync,backup} from 'node:sqlite'
import {mkdirSync,openSync,closeSync,unlinkSync} from 'node:fs'
import {join} from 'node:path'

export async function copyDatabase(source,target,restore=false){
  const db=new DatabaseSync(source,{readOnly:true})
  let created=false
  try{
    if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok'||
       db.prepare('PRAGMA foreign_key_check').get())throw Error('원본 무결성 오류')
    db.prepare('SELECT title FROM versions LIMIT 1').get()
    closeSync(openSync(target,'wx',0o600))
    created=true
    await backup(db,target)
    const copy=new DatabaseSync(target)
    try{
      if(restore)copy.exec('DELETE FROM links')
      if(copy.prepare('PRAGMA integrity_check').get().integrity_check!=='ok'||
         copy.prepare('PRAGMA foreign_key_check').get())throw Error('복사본 무결성 오류')
    }finally{copy.close()}
  }catch(e){
    if(created)unlinkSync(target)
    throw e
  }finally{db.close()}
}
if(import.meta.main){
  requireSQLite(process.env)
  process.umask(0o077)
  const dir=process.env.DATA_DIR||'./data'
  const file=join(dir,'solo.db')
  const [mode,path]=process.argv.slice(2)
  if(mode==='backup'&&path)await copyDatabase(file,path)
  else if(mode==='restore'&&path){
    mkdirSync(dir,{recursive:true,mode:0o700})
    await copyDatabase(path,file,true)
  }else throw Error('backup 또는 restore 및 백업 파일 경로를 지정하세요.')
}
