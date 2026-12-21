import {decode} from './dist/codec.mjs'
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
    const data=decode(bytes)
    requireThat(typeof data?.op==='string')
    return data
  }catch{requireThat(false)}
}

const operations={
  draft:['ticket','baseRev','change'],drafts:[],claim:['ticket','session'],discard:['ticket'],
  create:['ticket','assets','requestId','baseRev','rev','parent','title','tags','content'],
  save:['ticket','assets','id','baseRev','rev','requestId','parent','title','tags','content','metadataOnly','convert'],
  restore:['id','baseRev','rev','requestId','version'],
  workspace:[],list:['q'],history:['id'],get:['id'],version:['id','version'],
  evidence:['ref'],share:['id','baseRev','rev'],read:['key'],revoke:['id'],
  trash:['id','baseRev','rev'],recover:['id','baseRev','rev'],
  login:['password'],logout:[],status:[],assist:['body','prompt','includeSchema','documentContext']
}
export function checkEnvelope(op,data){
  requireThat(Object.hasOwn(operations,op))
  if(data.protocolVersion===undefined){
    requireThat(!['workspace','draft','drafts','discard','claim','evidence'].includes(op)&&!('assets' in data||'ticket' in data))
    requireThat(!('content' in data || 'requestId' in data || 'convert' in data || 'metadataOnly' in data))
    if(op==='assist')fields(data,['op',...operations.assist])
  }else{
    requireThat(data.protocolVersion===2,422,'지원하지 않는 API 버전입니다.')
    if(op==='assist'&&'aiVersion' in data){
      requireThat(data.aiVersion===1,422,'지원하지 않는 AI 버전입니다.')
      fields(data,['op','protocolVersion','aiVersion','profileId','prompt','body','context','retrieval','base'])
      if('base' in data){
        fields(data.base,['id','rev'])
        requireThat(positive(data.base.id)&&positive(data.base.rev))
      }
      requireThat(!('profileId' in data)||valid(data.profileId,32))
    }else fields(data,['op','protocolVersion',...operations[op]])
  }
  if('baseRev' in data && 'rev' in data)requireThat(data.baseRev===data.rev)
}
