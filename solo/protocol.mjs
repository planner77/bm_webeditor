import {createHash} from 'node:crypto'

export const digest = s => createHash('sha256').update(s).digest('hex')
export function requireThat(ok,status=400,message='입력 내용을 확인하세요.'){
  if(!ok)throw Object.assign(new Error(message),{status})
}
export const positive=n=>Number.isSafeInteger(n)&&n>0
export const valid=(s,n)=>typeof s==='string' && s.length<=n && s.isWellFormed() && !s.includes('\0')
export const requestKey=s=>typeof s==='string' && /^[A-Za-z0-9_-]{1,64}$/.test(s)

export function fields(data,allowed){
  requireThat(data && typeof data==='object' && !Array.isArray(data) &&
    Object.keys(data).every(k=>allowed.includes(k)))
}

// JSON.parse handles grammar. Scan the original tokens as well, before dispatch,
// because JSON.parse alone silently discards earlier occurrences of a key.
export function parseRequest(bytes){
  try{
    const text=new TextDecoder('utf8',{fatal:true,ignoreBOM:true}).decode(bytes)
    const stack=[]
    for(let i=0;i<text.length;i++){
      const c=text[i]
      if(c==='{'||c==='['){
        requireThat(stack.length<80)
        stack.push(c==='{'?new Set():null)
      }else if(c==='}'||c===']')stack.pop()
      else if(c==='"'){
        const start=i
        while(++i<text.length && text[i]!=='"')if(text[i]==='\\')i++
        const value=JSON.parse(text.slice(start,i+1))
        requireThat(valid(value,3200000))
        let j=i+1
        while(' \r\n\t'.includes(text[j]))j++
        if(text[j]===':'){
          const keys=stack.at(-1)
          requireThat(keys && !keys.has(value))
          keys.add(value)
        }
      }
    }
    const data=JSON.parse(text)
    requireThat(typeof data?.op==='string')
    return data
  }catch{requireThat(false)}
}

const operations={
  create:['requestId','baseRev','rev','parent','title','tags','content'],
  save:['id','baseRev','rev','requestId','parent','title','tags','content','metadataOnly','convert'],
  restore:['id','baseRev','rev','requestId','version'],
  list:['q'],history:['id'],get:['id'],version:['id','version'],
  share:['id','baseRev','rev'],read:['key'],revoke:['id'],
  trash:['id','baseRev','rev'],recover:['id','baseRev','rev'],
  login:['password'],logout:[],status:[],assist:['body','prompt','includeSchema','documentContext']
}
export function checkEnvelope(op,data){
  requireThat(Object.hasOwn(operations,op))
  if(data.protocolVersion===undefined){
    requireThat(!('content' in data || 'requestId' in data || 'convert' in data || 'metadataOnly' in data))
    if(op==='assist')fields(data,['op',...operations.assist])
  }else{
    requireThat(data.protocolVersion===2,422,'지원하지 않는 API 버전입니다.')
    fields(data,['op','protocolVersion',...operations[op]])
  }
  if('baseRev' in data && 'rev' in data)requireThat(data.baseRev===data.rev)
}
