import {decode} from '../document/views/json.mjs'
export const proposalInstruction=`구조화 편집 제안 JSON v1을 반환하세요. 본문만 편집 대상으로 삼으세요.
코드 울타리나 설명 없이 {"version":1,"operations":[{"op":"replace","block":1,"from":0,"to":2,"before":"원문","text":"대안"}]} 형태로 작성하세요.
block은 본문의 줄바꿈(CRLF 포함)과 탭으로 나눈 1부터 시작하는 구간 번호입니다. from/to는 해당 구간 안 UTF-16 좌표이며 끝은 제외합니다.
add는 from=to와 빈 before, delete는 빈 text, replace는 비어 있지 않은 before와 text를 사용하세요. before는 해당 원문과 정확히 같아야 합니다. 최대 24개이며 범위는 겹치면 안 됩니다. 구간이 비어 있으면 위치 0에 추가할 수 있습니다.`

export const proposalError='구조화 제안의 형식이나 편집 범위를 확인할 수 없습니다. 다시 요청하세요.'
export const staleProposal='편집본 또는 저장 버전이 바뀌었습니다. 편집 화면에서 다시 선택하세요.'
const segmenter=new Intl.Segmenter(undefined,{granularity:'grapheme'})
const exact=(value,keys)=>value!==null&&typeof value==='object'&&!Array.isArray(value)&&
  Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key))
const clean=value=>typeof value==='string'&&value.length<=8000&&value.isWellFormed()&&
  !/[<\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/u.test(value)&&
  !/\b(?:javascript|vbscript|data)\s*:/iu.test(value)
const boundary=(segments,text,pos)=>pos===text.length||segments.containing(pos)?.index===pos

export function validateTextBoundary(text,from,to){
  const segments=segmenter.segment(text)
  if(!boundary(segments,text,from)||!boundary(segments,text,to))throw Error()
}

function blocks(text){
  const parts=[]
  let start=0
  for(const match of text.matchAll(/\r\n|\r|\n|\t/g)){
    parts.push({start,text:text.slice(start,match.index)})
    start=match.index+match[0].length
  }
  parts.push({start,text:text.slice(start)})
  return parts
}

export function parseProposal(answer,scope,basis){
  try{
    if(typeof answer!=='string'||answer.length>100000)throw Error()
    const value=decode(new TextEncoder().encode(answer))
    if(!exact(value,['version','operations'])||value.version!==1||!Array.isArray(value.operations)||
      !value.operations.length||value.operations.length>24)throw Error()
    const source=blocks(scope.text)
    const operations=value.operations.map(edit=>{
      if(!exact(edit,['op','block','from','to','before','text']))throw Error()
      const {op,block,from,to,before,text}=edit
      if(!Number.isSafeInteger(block)||block<1||block>source.length||!clean(text))throw Error()
      const target=source[block-1]
      if(!Number.isSafeInteger(from)||!Number.isSafeInteger(to)||from<0||to<from||to>target.text.length)throw Error()
      validateTextBoundary(target.text,from,to)
      if(before!==target.text.slice(from,to)||before===text||
        op!==(from===to?'add':text?'replace':'delete'))throw Error()
      const start=target.start+from,end=target.start+to
      return {...edit,relativeFrom:from,start,end,...scope.resolve(start,end,text)}
    }).sort((a,b)=>a.start-b.start||a.end-b.end)
    if(operations.some((edit,i)=>i&&(edit.start<operations[i-1].end||edit.start===operations[i-1].start)))throw Error()
    return {answer,basis,operations}
  }catch{throw Error(proposalError)}
}

export function markdownScope(source,range){
  const offset=range?.from??0
  return {text:range?.text??source,resolve(start,end){
    const from=offset+start,to=offset+end
    validateTextBoundary(source,from,to)
    return {from,to}
  }}
}

export function replaceMarkdown(source,operations){
  const {from}=operations[0],to=operations.at(-1).to
  let cursor=from,replacement=''
  for(const edit of operations){
    if(source.slice(edit.from,edit.to)!==edit.before)throw Error(staleProposal)
    replacement+=source.slice(cursor,edit.from)+edit.text
    cursor=edit.to
  }
  const next=source.slice(0,from)+replacement+source.slice(to)
  if(next.length>500000||!next.isWellFormed())throw Error(proposalError)
  return {from,to,next}
}

export const textareaValue=source=>source.replace(/\r\n?/g,'\n')

export function textareaEdit(source,{from,to,next}){
  const before=textareaValue(source),after=textareaValue(next)
  if(before===after)throw Error(proposalError)
  // Include neighboring line endings that a raw edit can join into CRLF.
  const start=textareaValue(source.slice(0,from)).length-Number(source[from-1]==='\r')
  const suffix=textareaValue(source.slice(to)).length-Number(source[to]==='\n')
  const end=before.length-suffix
  const replacement=after.slice(start,after.length-suffix)
  if(before.slice(0,start)+replacement+before.slice(end)!==after)throw Error(proposalError)
  return {start,end,replacement,after}
}
