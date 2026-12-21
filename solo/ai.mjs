import {estimate,messagesFor,fits,countUsage} from './budget.mjs'
import {retrievalSession} from './tools.mjs'
import {material} from './context.mjs'
import http from 'node:http'
import https from 'node:https'
import {lookup} from 'node:dns/promises'
import {requireThat} from './protocol.mjs'
import {profiles} from './profiles.mjs'
import {decode} from './dist/codec.mjs'

function streamed(bytes){
  let content='',done=false,usage
  const s=new TextDecoder('utf8',{fatal:true}).decode(bytes)
  for(const event of s.replace(/\r\n?/g,'\n').split('\n\n')){
    const lines=event.split('\n').filter(l=>l&&!l.startsWith(':'))
    if(!lines.length)continue
    if(done||lines.some(l=>!l.startsWith('data:')))throw Error()
    const data=lines.map(l=>l.slice(5).trimStart()).join('\n')
    if(data==='[DONE]'){done=true;continue}
    const part=decode(Buffer.from(data))
    if(part.error||!Array.isArray(part.choices))throw Error()
    if(part.usage)usage=part.usage
    if(!part.choices.length&&part.usage)continue
    const [choice]=part.choices
    const delta=choice.delta
    if(part.choices.length!==1||(delta.role!=null&&delta.role!=='assistant')||delta.tool_calls||delta.function_call||
      (choice.finish_reason!=null&&choice.finish_reason!=='stop')||
      (delta.content!=null&&typeof delta.content!=='string'))throw Error()
    content+=delta.content??''
    if(content.length>500000)throw Error()
  }
  if(!done)throw Error()
  return {choices:[{message:{content}}],usage}
}

async function send(profile,payload,signal,beforeSend){
  const {url,key}=profile
  const {address}=await lookup(url.hostname,{family:4})
  const local=address==='127.0.0.1'
  if(!local&&!/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address))throw Error()
  if(!local&&url.protocol!=='https:')throw Error()
  const transport=url.protocol==='https:'?https:http
  const headers={'Content-Type':'application/json','Accept-Encoding':'identity'}
  if(key)headers.Authorization='Bearer '+key
  await beforeSend()
  signal.throwIfAborted()
  const bytes=await new Promise((resolve,reject)=>{
    const req=transport.request(url,{method:'POST',headers,agent:false,family:4,rejectUnauthorized:true,
      lookup:(_name,_opts,done)=>done(null,address,4),signal},res=>{
      const chunks=[]
      let size=0
      res.on('error',reject)
      res.on('data',b=>{
        size+=b.length
        if(size>2000000)res.destroy(Error())
        else chunks.push(b)
      })
      res.on('end',()=>{
        if(res.statusCode===200)return resolve(Buffer.concat(chunks))
        reject(Object.assign(Error(),{upstream:res.statusCode}))
      })
    })
    req.on('error',reject)
    // A session or revision may expire during connection establishment.
    req.once('socket',socket=>socket.once(url.protocol==='https:'?'secureConnect':'connect',()=>{
      try{beforeSend();req.end(JSON.stringify(payload))}catch(e){req.destroy(e)}
    }))
  })
  return payload.stream?streamed(bytes):decode(bytes)
}

export function assist(env,request){return suggest(profiles(env),request)}

export async function suggest(config,request,{cancel,authorize=()=>{},read}={}){
  const {body,prompt}=request
  let data
  try{data=material(request,config?.contextOptions??{schema:true,path:true})}catch{requireThat(false,400,'추가 문맥을 확인하세요.')}
  requireThat(config,503,'LLM 연결 설정이 필요합니다.')
  const profile=config.models.find(m=>m.id===(request.profileId??config.defaultProfileId))
  requireThat(profile,422,'사용 모델을 다시 선택하세요.')
  if(request.aiVersion)requireThat(!(body?.length+ (data.excerpts??[]).reduce((n,e)=>n+e.text.length,0)>60000||
    prompt?.length>2000),413,'본문과 주변 자료는 합계 6만 자, 요청은 2천 자까지 보낼 수 있습니다.')
  requireThat(typeof body==='string'&&body.length<=60000&&typeof prompt==='string'&&
    prompt.trim()&&prompt.length<=2000,400,'본문은 6만 자, 요청은 2천 자 이내로 입력하세요.')
  const deadline=Date.now()+config.timeout
  const timeout=AbortSignal.timeout(config.timeout)
  const signal=cancel?AbortSignal.any([timeout,cancel]):timeout
  const check=()=>{
    requireThat(!signal.aborted&&Date.now()<deadline,request.aiVersion?504:502,'요청이 취소되었거나 시간이 초과됐습니다.')
    authorize()
    if(request.base)read([request.base])
  }
  const session=request.retrieval===undefined?null:
    retrievalSession(profile.supportsTools&&config.tools,request,read,check)
  if(session)data.documents=session.approved
  const messages=messagesFor(data)
  const {limit}=profile.budget
  const usage=[]
  let spent=0
  const beforeSend=()=>{check();session?.current();check()}
  async function dispatch(payload){
    const stopped=Promise.withResolvers()
    const abort=()=>stopped.reject(Error())
    signal.addEventListener('abort',abort,{once:true})
    try{return await Promise.race([send(profile,payload,signal,beforeSend),stopped.promise])}
    finally{signal.removeEventListener('abort',abort)}
  }
  try{
    for(let round=0;;round++){
      const tools=session&&round<config.tools.rounds?session.tools:undefined
      const payload={model:profile.model,stream:!session&&config.stream&&profile.supportsStream,
        max_tokens:config.output,temperature:config.temperature,messages,tools}
      const cost=estimate(messages,tools)
      requireThat(fits(limit,spent,cost),413,'입력 예산을 넘었습니다. 전송 범위를 줄여 다시 확인하세요.')
      spent+=cost
      beforeSend()
      const result=await dispatch(payload)
      beforeSend()
      if(result.error||!Array.isArray(result.choices)||result.choices.length!==1)throw Error()
      const measured=countUsage(cost,result.usage)
      usage.push(measured)
      if(config.logUsage)console.info(measured)
      const [choice]=result.choices
      const {content:answer,tool_calls:calls,function_call:legacy,role}=choice.message
      if(legacy||role!==undefined&&role!=='assistant')throw Error()
      if(calls!==undefined){
        if(!tools||choice.finish_reason!=='tool_calls'||!Array.isArray(calls)||calls.length!==1||
          (answer!=null&&answer!==''))throw Error()
        const nextTools=round+1<config.tools.rounds?tools:undefined
        messages.push(...session.execute(calls[0],pair=>fits(limit,spent,estimate([...messages,...pair],nextTools))))
        continue
      }
      if((choice.finish_reason!=null&&choice.finish_reason!=='stop')||
        typeof answer!=='string'||!answer.trim()||answer.length>500000)throw Error()
      if(config.models.some(m=>answer.includes(m.url.origin)||(m.key&&answer.includes(m.key))))throw Error()
      return {answer,...session?.summary(),...request.aiVersion?{usage}:{}}
    }
  }catch(e){
    if([401,403,409,413,502,503,504].includes(e.status))throw e
    if(request.aiVersion){
      requireThat(!signal.aborted,504,'요청이 취소되었거나 시간이 초과됐습니다.')
      requireThat(e.upstream!==401&&e.upstream!==403,502,'모델 인증 설정을 확인하세요.')
      requireThat(e.upstream!==413&&e.upstream!==400,413,'모델이 입력을 거절했습니다. 분량과 옵션을 확인하세요.')
      requireThat(e.upstream!==429,502,'모델 요청이 많습니다. 잠시 후 다시 시도하세요.')
    }
    requireThat(false,502,'모델 주소, 인증서, 응답 형식 또는 연결 상태를 확인하세요.')
  }finally{session?.dispose()}
}
