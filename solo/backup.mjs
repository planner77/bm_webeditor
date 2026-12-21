import {copyImages} from './images.mjs'
import {validateDatabase} from './schema.mjs'
import {requireSQLite} from './database.mjs'
import {DatabaseSync,backup} from 'node:sqlite'
import {readdirSync,lstatSync,mkdirSync,openSync,closeSync,linkSync,mkdtempSync,rmSync} from 'node:fs'
import {join,dirname} from 'node:path'

export async function copyDatabase(source,target,restore=false){
  let db,dir,owned=false
  const dest=target+'.images'
  try{
    if(lstatSync(target,{throwIfNoEntry:false})||lstatSync(dest,{throwIfNoEntry:false}))
      throw Object.assign(Error('대상 파일이 이미 존재합니다.'),{code:'EEXIST'})
    db=new DatabaseSync(source,{readOnly:true})
    db.exec('BEGIN')
    validateDatabase(db)
    // Keep a partially restored DB (including any live share links) private.
    dir=mkdtempSync(join(dirname(target),'.solo-copy-'))
    const file=join(dir,'snapshot')
    closeSync(openSync(file,'wx',0o600))
    await backup(db,file)
    db.exec('COMMIT')
    const copy=new DatabaseSync(file)
    try{
      validateDatabase(copy)
      if(restore){
        copy.exec('DELETE FROM links')
        validateDatabase(copy)
      }
      const stage=join(dir,'images')
      mkdirSync(stage,{mode:0o700})
      if(copyImages(copy,source+'.images',stage)){
        mkdirSync(dest,{mode:0o700})
        owned=true
        for(const name of readdirSync(stage))linkSync(join(stage,name),join(dest,name))
      }
    }finally{copy.close()}
    linkSync(file,target) // atomic, same filesystem, no replacement
  }catch(e){
    if(owned)rmSync(dest,{recursive:true,force:true})
    if(e.code==='EEXIST')throw e
    if(e.errcode===13||e.code==='ENOSPC'||e.code==='SQLITE_FULL')
      throw Object.assign(Error('백업 저장 공간이 부족합니다.'),{code:'ENOSPC'})
    throw Error('백업 또는 복원 무결성을 확인할 수 없습니다.')
  }finally{
    db?.close()
    if(dir)rmSync(dir,{recursive:true,force:true})
  }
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
