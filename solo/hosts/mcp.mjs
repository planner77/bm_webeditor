// Server-side adapter for an authenticated host transport.
import {setImmediate as yieldToTransport} from 'node:timers/promises'
import {decode} from '../dist/codec.mjs'
import {retrievalSession} from '../tools.mjs'

export const protocolVersion='2025-11-25'
const maxWireBytes=16*1024
const identity=['host','user','session']
const operations=new Set(['initialize','ping','tools/list','tools/call',
  'notifications/initialized','notifications/cancelled'])
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
const fields=(value,allowed)=>object(value)&&Object.keys(value).every(key=>allowed.includes(key))
const text=(value,max)=>typeof value==='string'&&value.length>0&&value.length<=max&&
  value.isWellFormed()&&!/[\x00-\x1f\x7f]/.test(value)
const requestId=value=>Number.isSafeInteger(value)||text(value,128)
const bounded=(value,max)=>Number.isSafeInteger(value)&&value>=1&&value<=max
const fail=()=>{throw Object.assign(Error('MCP grant unavailable'),{status:403})}
const error=(id,code,message)=>({jsonrpc:'2.0',id,error:{code,message}})
const success=(id,result)=>({jsonrpc:'2.0',id,result})
const unavailable=id=>error(id,-32001,'Grant unavailable')
const validBinding=value=>fields(value,identity)&&identity.every(key=>text(value[key],128))

function snapshot(selection){
  const {context,retrieval}=selection??{}
  const optionalFlags=['extended','related','images']
  if(!fields(selection,['context','retrieval'])||
    !fields(context,['kind','schemaParts'])||!['markdown','rich'].includes(context.kind)||
    (context.schemaParts!==undefined&&(!Array.isArray(context.schemaParts)||
      context.schemaParts.length>4||new Set(context.schemaParts).size!==context.schemaParts.length||
      !context.schemaParts.every(part=>['site','table','document','asset'].includes(part))))||
    !fields(retrieval,['documents','search',...optionalFlags])||
    !Array.isArray(retrieval.documents)||retrieval.documents.length>10||
    typeof retrieval.search!=='boolean'||
    optionalFlags.some(key=>Object.hasOwn(retrieval,key)&&typeof retrieval[key]!=='boolean')||
    (retrieval.related&&(!retrieval.extended||!retrieval.search))||(retrieval.images&&!retrieval.related)||
    !retrieval.documents.every(doc=>fields(doc,['id','rev','version'])&&
      bounded(doc.id,Number.MAX_SAFE_INTEGER)&&bounded(doc.rev,Number.MAX_SAFE_INTEGER)&&
      (!Object.hasOwn(doc,'version')||(retrieval.extended&&bounded(doc.version,doc.rev-1))))||
    new Set(retrieval.documents.map(doc=>doc.id)).size!==retrieval.documents.length)fail()
  return Object.freeze({
    context:Object.freeze({kind:context.kind,schemaParts:Object.freeze([...(context.schemaParts??[])])}),
    retrieval:Object.freeze({...retrieval,documents:Object.freeze(retrieval.documents.map(doc=>Object.freeze({...doc})))})
  })
}

export function createMcpAdapter({enabled=false,approvedHosts=[],authorize,read,audit=()=>{},
  ttlMs=60_000,maxGrants=16,maxCalls=5,policy={}}={}){
  const {limit=10,search=false}=policy
  if(enabled===true&&(!Array.isArray(approvedHosts)||!approvedHosts.every(host=>text(host,128))||
    typeof authorize!=='function'||typeof read!=='function'||typeof audit!=='function'||
    !bounded(ttlMs,300_000)||!bounded(maxGrants,64)||!bounded(maxCalls,5)||
    !bounded(limit,10)||typeof search!=='boolean'))throw TypeError('Invalid MCP adapter settings')
  const hosts=new Set(enabled===true?approvedHosts:[])
  const grants=new Set()
  const toolPolicy=Object.freeze({limit,search,log:false})
  function record(operation,outcome){
    try{audit({operation,outcome})}catch{}
  }
  function open(binding,selection,{signal}={}){
    if(enabled!==true||grants.size>=maxGrants||signal?.aborted||
      !validBinding(binding)||!hosts.has(binding.host)){
      record('grant','denied')
      fail()
    }
    const principal=Object.freeze({...binding})
    const scope=snapshot(selection)
    if(scope.retrieval.search&&!search){
      record('grant','denied')
      fail()
    }
    const expiresAt=performance.now()+ttlMs
    const pending=new Map(),ids=new Set()
    let stage='new',session,calls=0,revoked=false
    let expiry
    function revoke(){
      if(revoked)return
      revoked=true
      clearTimeout(expiry)
      signal?.removeEventListener('abort',revoke)
      for(const controller of pending.values())controller.abort()
      pending.clear()
      ids.clear()
      session?.dispose()
      session=null
      grants.delete(revoke)
      record('grant','revoked')
    }
    function check(){
      if(!revoked&&performance.now()>=expiresAt)revoke()
      if(revoked||signal?.aborted)fail()
      let allowed
      try{allowed=authorize(principal,scope)}catch{}
      if(allowed!==true||revoked||performance.now()>=expiresAt){revoke();fail()}
    }
    function lookupSession(){
      session??=retrievalSession(toolPolicy,scope,(documents,body)=>read(documents,body,principal),check)
      return session
    }
    check()
    grants.add(revoke)
    expiry=setTimeout(revoke,ttlMs)
    expiry.unref()
    signal?.addEventListener('abort',revoke,{once:true})
    record('grant','opened')

    async function dispatch(raw,caller,{signal:requestSignal}={}){
      if(typeof raw!=='string'&&!(raw instanceof Uint8Array))return error(null,-32700,'Parse error')
      if(Buffer.byteLength(raw)>maxWireBytes)return error(null,-32600,'Request too large')
      let message
      try{message=decode(Buffer.from(raw))}catch{return error(null,-32700,'Parse error')}
      const {id,method,params={}}=message??{}
      if(!fields(message,['jsonrpc','id','method','params'])||message.jsonrpc!=='2.0'||
        !text(method,128)||(Object.hasOwn(message,'id')&&!requestId(id)))return error(null,-32600,'Invalid request')
      const notification=id===undefined
      const operation=operations.has(method)?method:'unknown'
      const reject=(value,outcome='rejected')=>{record(operation,outcome);return notification?null:value}
      const invalid=()=>reject(error(id,-32602,'Invalid params'))
      if(!validBinding(caller)||!identity.every(key=>caller[key]===principal[key]))
        return reject(unavailable(id),'denied')
      try{check()}catch{return reject(unavailable(id),'denied')}
      if(requestSignal?.aborted)return reject(null,'cancelled')
      if(operation==='unknown')return reject(error(id,-32601,'Method not found'))
      if(notification!==method.startsWith('notifications/'))return reject(error(id,-32600,'Invalid request'))
      if(notification){
        if(method==='notifications/initialized'&&stage==='initializing'&&fields(params,['_meta'])){
          stage='ready'
          return reject(null,'accepted')
        }
        if(method==='notifications/cancelled'&&fields(params,['requestId','reason','_meta'])&&requestId(params.requestId)){
          pending.get(params.requestId)?.abort()
          return reject(null,'accepted')
        }
        return invalid()
      }
      if(ids.has(id))return reject(error(id,-32600,'Duplicate request ID'))
      if(ids.size>=128)return reject(error(id,-32002,'Request limit reached'))
      ids.add(id)
      let result
      if(method==='initialize'){
        if(stage!=='new')return reject(error(id,-32600,'Already initialized'))
        if(!fields(params,['protocolVersion','capabilities','clientInfo','_meta'])||
          !text(params.protocolVersion,32)||!object(params.capabilities)||!object(params.clientInfo)||
          !text(params.clientInfo.name,128)||!text(params.clientInfo.version,128))return invalid()
        stage='initializing'
        result={protocolVersion,capabilities:{tools:{listChanged:false}},
          serverInfo:{name:'bm-webeditor',version:'0.1.0'}}
      }else if(method==='ping'){
        if(!fields(params,['_meta']))return invalid()
        result={}
      }else{
        if(stage!=='ready')return reject(error(id,-32003,'Initialization required'))
        if(method==='tools/list'){
          if(!fields(params,['_meta']))return invalid()
          try{
            const lookup=lookupSession()
            lookup.current()
            result={
              tools:lookup.tools.map(({function:{name,description,parameters}})=>({
                name,description,inputSchema:parameters,annotations:{readOnlyHint:true}
              })),
              _meta:{'bm-webeditor/documents':lookup.approved}
            }
          }catch{revoke();return reject(unavailable(id),'denied')}
        }else{
          if(!fields(params,['name','arguments','_meta'])||!text(params.name,128)||
            (Object.hasOwn(params,'arguments')&&!object(params.arguments)))return invalid()
          if(calls>=maxCalls||pending.size)return reject(error(id,-32002,'Tool call limit reached'))
          const controller=new AbortController()
          pending.set(id,controller)
          const callSignal=requestSignal?AbortSignal.any([controller.signal,requestSignal]):controller.signal
          try{
            await yieldToTransport(undefined,{signal:callSignal})
            check()
            const lookup=lookupSession()
            if(!lookup.tools.some(tool=>tool.function.name===params.name))return invalid()
            calls++
            const [,response]=lookup.execute({id:'rpc_'+calls,type:'function',
              function:{name:params.name,arguments:JSON.stringify(params.arguments??{})}})
            lookup.current()
            callSignal.throwIfAborted()
            result={content:[{type:'text',text:response.content}],isError:false}
          }catch(problem){
            if(callSignal.aborted)return reject(null,'cancelled')
            if([401,403,404,409,422,503].includes(problem?.status)){
              revoke()
              return reject(unavailable(id),'denied')
            }
            const message=problem?.status===413?'Result exceeds the grant limits':'Tool call rejected'
            record(operation,'rejected')
            return success(id,{content:[{type:'text',text:message}],isError:true})
          }finally{pending.delete(id)}
        }
      }
      try{check()}catch{return reject(unavailable(id),'denied')}
      record(operation,'accepted')
      if(revoked||requestSignal?.aborted)return null
      // List responses must not expose the session's mutable references to the transport.
      return success(id,structuredClone(result))
    }
    return Object.freeze({dispatch,revoke})
  }
  return Object.freeze({open})
}
