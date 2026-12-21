// Used by the preview and by the server. Never serialize whole document or database rows.
export const siteSchema = {
  site: '개인 문서함 > 상위 문서 > 현재 문서. Markdown 본문과 쉼표로 구분한 태그를 편집한다.',
  books: 'id는 문서, parent는 상위 문서, rev는 현재 저장 버전이다. 최상위의 parent는 null이다.',
  versions: '문서와 버전(id, rev)별로 title, body, tags, updated를 보관한다. version_content가 원본 형식을 구분한다. Markdown은 body가 원문이고 서식 문서는 payload가 원본이다. 복원은 새 버전이며 작성 중인 초안은 저장본과 다를 수 있다.',
  sharing: '공유는 저장된 특정 버전만 읽을 수 있다. 다른 문서와 하위 문서는 포함되지 않는다.'
}

export function documentPath(doc, list){
  const byId=new Map(list.filter(d=>!d.trashed).map(d=>[d.id,d]))
  const seen=new Set([doc.id])
  const ancestors=[]
  let parent=doc.parent
  while(parent!==null){
    const row=byId.get(parent)
    if(!row || seen.has(parent) || ancestors.length>=16)return null
    ancestors.unshift(row.title)
    seen.add(parent)
    parent=row.parent
  }
  return {ancestors,title:doc.title,tags:doc.tags}
}

export function additionalContext({includeSchema=false,documentContext}){
  const output={}
  if(typeof includeSchema!=='boolean')throw Error('invalid schema option')
  if(includeSchema)output.structure=siteSchema
  if(documentContext!==undefined){
    const {ancestors,title,tags}=documentContext
    const valid=(s,max)=>typeof s==='string'&&s.length<=max&&!s.includes('\0')
    if(!Array.isArray(ancestors)||ancestors.length>16||!ancestors.every(t=>valid(t,180))||
      !valid(title,180)||!valid(tags,500))throw Error('invalid document context')
    output.document={ancestors,title,tags}
  }
  return output
}

import descriptions from './dist/ai-schema.mjs'

export const schemaLabels={site:'사이트 구조·문서 스키마 설명',document:'문서 블록·목록',table:'표·병합 규칙',asset:'이미지·첨부 참조'}
export function description(part,kind){
  if(part==='site')return siteSchema
  const value=descriptions[part]
  if(value?.schemaVersion!==1)throw Error('unsupported schema')
  return {...value,format:kind==='markdown'?'Markdown 원문 유지, 서식 구조는 참고용':'서식 원본에서 추출한 평문'}
}

function only(value,keys){
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)))throw Error()
}

// This is the only projection used for both the preview and the model message.
export function material(request,options){
  const {body,prompt,context}=request
  if(!request.aiVersion){
    if((request.includeSchema&&!options.schema)||(request.documentContext&&!options.path))throw Error()
    return {prompt,body,...additionalContext(request)}
  }
  const data={prompt,body}
  if(context===undefined)return data
  only(context,['kind','source','mode','metadata','schemaParts','excerpts'])
  const {kind,source,mode,metadata,schemaParts}=context
  if(!['markdown','rich'].includes(kind)||!['draft','saved'].includes(source)||!['document','selection'].includes(mode))throw Error()
  if(mode==='selection'&&(!body||typeof body!=='string'))throw Error()
  if(context.excerpts!==undefined){
    if(mode!=='selection'||!Array.isArray(context.excerpts)||context.excerpts.length>8)throw Error()
    data.excerpts=context.excerpts.map(item=>{
      only(item,['kind','text'])
      if(!['heading','paragraph'].includes(item.kind)||typeof item.text!=='string'||!item.text)throw Error()
      return {kind:item.kind,text:item.text}
    })
  }
  if(metadata!==undefined){
    if(!options.path)throw Error()
    only(metadata,['ancestors','title','tags'])
    data.document=additionalContext({documentContext:metadata}).document
  }
  if(schemaParts!==undefined){
    if(!options.schema||!Array.isArray(schemaParts)||new Set(schemaParts).size!==schemaParts.length)throw Error()
    for(const part of schemaParts){
      if(typeof part!=='string'||!Object.hasOwn(schemaLabels,part))throw Error()
      if(request.retrieval)(data.schemaParts??=[]).push(part)
      else if(part==='site')data.structure=description(part,kind)
      else (data.descriptions??={})[part]=description(part,kind)
    }
  }
  return data
}
