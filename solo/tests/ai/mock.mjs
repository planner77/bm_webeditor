import http from 'node:http'
import {once} from 'node:events'
import {site} from '../../server.mjs'
import {library} from '../../store.mjs'
export const input={op:'assist',protocolVersion:2,aiVersion:1,body:'본문',prompt:'요약'}
export const profile={id:'a',label:'작성',model:'sample-a',contextWindow:32768,supportsStream:true,supportsTools:true}
export const answer=(content='정상')=>({choices:[{message:{content},finish_reason:'stop'}]})
export function settings(...models){
  return {LLM_PROFILES:JSON.stringify(models),LLM_DEFAULT_PROFILE:models[0]?.id}
}
export async function mock(t){
  const state={calls:[],reply:()=>answer()}
  const server=http.createServer(async(req,res)=>{
    let data=''
    for await(const chunk of req)data+=chunk
    const call={...JSON.parse(data),auth:req.headers.authorization}
    state.calls.push(call)
    const result=await state.reply(call,res)
    if(result)res.end(JSON.stringify(result))
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{server.closeAllConnections();server.close()})
  return Object.assign(state,{url:'http://127.0.0.1:'+server.address().port})
}
export async function app(t,env){
  const origin='http://127.0.0.1:8310',password='synthetic-only-password'
  const db=library(':memory:')
  const server=site({...env,PUBLIC_ORIGIN:origin,OWNER_PASSWORD:password},()=>db)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{server.closeAllConnections();server.close()})
  let cookie=''
  async function post(data,status=200,headers={},signal){
    const r=await fetch('http://127.0.0.1:'+server.address().port+'/api',{
      method:'POST',headers:{origin,cookie,'Content-Type':'application/json',...headers},
      body:typeof data==='string'?data:JSON.stringify(data),signal})
    if(r.status!==status)throw Error('expected '+status+' got '+r.status+' for '+data.op)
    if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
    return r.json()
  }
  const login=()=>post({op:'login',password})
  await login()
  return {db,post,login}
}
