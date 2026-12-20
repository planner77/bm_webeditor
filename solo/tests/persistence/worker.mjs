import {site} from '../../server.mjs'
import {library} from '../../store.mjs'
import {workerData,parentPort} from 'node:worker_threads'

const {path,password,origin}=workerData
const server=site({OWNER_PASSWORD:password,PUBLIC_ORIGIN:origin},()=>library(path,stage=>{
  if(stage==='afterCommit'&&discard){
    discard=false
    server.closeAllConnections()
  }
}))
let discard=false
parentPort.on('message',()=>{
  discard=true
  parentPort.postMessage('armed')
})
server.listen(0,'127.0.0.1',()=>parentPort.postMessage(server.address().port))
