import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {library} from './store.mjs'

// Future adapters must implement run(op,data), ready(), close(). HTTP awaits all operations.
export function requireSQLite(config){
  if((config.DB_DRIVER??'sqlite')!=='sqlite')
    throw Error('지원하는 DB_DRIVER는 sqlite입니다. 다른 DB로 자동 전환하지 않습니다.')
}
export function openDatabase(config){
  requireSQLite(config)
  const folder=config.DATA_DIR||'./data'
  const mode=config.SOLO_READ_ONLY??'0'
  if(mode!=='0'&&mode!=='1')throw Error('SOLO_READ_ONLY는 0 또는 1로 지정하세요.')
  if(mode==='0')mkdirSync(folder,{recursive:true,mode:0o700})
  return library(join(folder,'solo.db'),undefined,mode==='1')
}
