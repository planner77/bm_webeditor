import {allowance} from './budget.mjs'
import {decode} from './dist/codec.mjs'

function check(ok){if(!ok)throw Error('설정 오류')}
function text(value,length=2048){
  check(typeof value==='string'&&value.trim()&&value===value.trim()&&value.length<=length&&
    value.isWellFormed()&&!/[\p{Cc}]/u.test(value))
  return value
}
export function flag(value,fallback=false){
  if(!value)return fallback
  check(value==='true'||value==='false')
  return value==='true'
}
export function number(value,min,max,fallback,fraction=false){
  if(!value)return fallback
  check((fraction?/^\d+(\.\d+)?$/:/^\d+$/).test(value))
  const n=Number(value)
  check(n>=min&&n<=max)
  return n
}

function toolPolicy(env){
  try{
    if(flag(env.AI_TOOLS_ENABLED)&&flag(env.AI_TOOLS_READ_ONLY,true))return {
      search:flag(env.AI_SEARCH_ENABLED),log:flag(env.AI_LOG_TOOL_CALLS),
      rounds:number(env.AI_TOOLS_MAX_ROUNDS,1,5,5),limit:number(env.AI_TOOLS_MAX_RESULTS,1,10,10)
    }
  }catch{} // Invalid tool settings must never enable access.
  return null
}

export function profiles(env){
  try{
    if(!flag(env.LLM_ENABLED,true))return null
    check(!env.LLM_PROVIDER||env.LLM_PROVIDER==='openai-compatible')
    const legacy=!env.LLM_PROFILES
    const output=number(env.LLM_MAX_OUTPUT_TOKENS,1,32768,legacy?undefined:4096)
    const settings={
      tools:toolPolicy(env),logUsage:flag(env.AI_LOG_TOKEN_USAGE),
      cap:number(env.AI_CONTEXT_MAX_TOKENS,512,1048576,16000),
      contextOptions:{selectionFirst:flag(env.AI_CONTEXT_SELECTION_FIRST,true),schema:flag(env.AI_CONTEXT_SCHEMA,true),path:flag(env.AI_CONTEXT_DOCUMENT_PATH,true)},
      output,timeout:number(env.LLM_TIMEOUT_MS,1000,180000,45000),
      temperature:number(env.LLM_TEMPERATURE,0,2,undefined,true),
      stream:flag(env.LLM_STREAM),legacy
    }
    let list,defaultProfileId=env.LLM_DEFAULT_PROFILE
    if(legacy){
      check(!defaultProfileId)
      defaultProfileId='legacy'
      list=[{id:'legacy',label:env.LLM_MODEL,url:env.LLM_URL,model:env.LLM_MODEL,supportsTools:false,supportsStream:false}]
    }else{
      check(!env.LLM_URL&&!env.LLM_MODEL&&!env.LLM_KEY)
      list=decode(Buffer.from(env.LLM_PROFILES))
    }
    check(Array.isArray(list)&&list.length>=1&&list.length<=8)
    const ids=new Set(),labels=new Set()
    const models=list.map(p=>{
      check(Object.keys(p).every(k=>['id','label','url','model','keySlot','contextWindow','supportsStream','supportsTools'].includes(k)))
      const {id,label,model,keySlot,contextWindow,supportsTools,supportsStream}=p
      check(/^[a-z][a-z0-9-]{0,31}$/.test(text(id))&&!ids.has(id)&&!labels.has(text(label,legacy?2048:60)))
      ids.add(id);labels.add(label)
      check(typeof supportsTools==='boolean'&&typeof supportsStream==='boolean')
      const url=new URL(text(p.url))
      check(!url.username&&!url.password&&!url.hash&&(url.protocol==='https:'||
        (url.protocol==='http:'&&['127.0.0.1','localhost'].includes(url.hostname))))
      if(!legacy)check(Number.isInteger(contextWindow)&&contextWindow>=2048&&contextWindow<=1048576&&
        contextWindow>output+Math.max(256,Math.ceil(contextWindow*.05)))
      let key=legacy?env.LLM_KEY:undefined
      if(keySlot!==undefined){
        check(Number.isInteger(keySlot)&&keySlot>=1&&keySlot<=8)
        key=text(env['LLM_KEY_'+keySlot],16384)
      }
      if(key)text(key,16384)
      return {budget:allowance(contextWindow,output,settings.cap),id,label,model:text(model),key,url,contextWindow,supportsTools,supportsStream}
    })
    check(ids.has(defaultProfileId))
    return {...settings,models,defaultProfileId}
  }catch{return null}
}

export function published(config,v2){
  if(!config)return {model:null}
  const {models,defaultProfileId}=config
  const model=models.find(p=>p.id===defaultProfileId).label
  return v2?{model,defaultProfileId,contextOptions:{...config.contextOptions,budgets:Object.fromEntries(models.map(m=>[m.id,m.budget])),tools:!!config.tools,search:!!config.tools?.search,limit:config.tools?.limit},profiles:models.map(({id,label,supportsStream,supportsTools})=>
    ({id,label,supportsStream,supportsTools}))}:{model}
}
