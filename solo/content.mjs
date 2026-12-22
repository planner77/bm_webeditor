import {validateFile,canonicalJSON,validateDocument,limits,ModelError,readMarkdown,searchProjection} from './dist/codec.mjs'
import {digest,fields,requireThat,valid} from './protocol.mjs'

export const projection='text-1'
export const supported=row=>row.kind==='markdown'||[1,2].includes(row.schema_version)
export const convertible=body=>readMarkdown(Buffer.from(body)).kind==='rich'

export function encode(content,v2=true,assets){
  requireThat(content && typeof content==='object')
  const {kind,source,document}=content
  if(kind==='markdown'){
    requireThat(assets===undefined)
    fields(content,['kind','source'])
    requireThat(valid(source,limits.text),v2&&typeof source==='string'&&source.length>limits.text?413:400)
    return {kind,body:source,body_sha256:digest(source),schema_version:null,
      payload:null,payload_sha256:null,projection_version:null}
  }
  requireThat(kind==='rich',422,'지원하지 않는 원본 형식입니다.')
  fields(content,['kind','document'])
  requireThat(document && typeof document==='object')
  try{
    if(assets!==undefined)validateFile({format:'bm.file',fileVersion:document.schemaVersion,title:'검사',tags:[],content,assets})
    else validateDocument(document)
    const payload=canonicalJSON(document)
    const body=searchProjection(document,()=>requireThat(assets!==undefined,422,'참조 권한을 확인할 수 없습니다.'))
    requireThat(body.length<=limits.text,413,'검색 본문 크기 제한을 초과했습니다.')
    return {kind,assets,body,body_sha256:digest(body),schema_version:document.schemaVersion,
      payload,payload_sha256:digest(payload),projection_version:document.schemaVersion===2?'text-2':projection}
  }catch(e){
    if(!(e instanceof ModelError))throw e
    let tooLarge=['TEXT','BYTES'].includes(e.code)
    if(e.code==='LENGTH'&&e.path.endsWith('.text')){
      // The schema checks each run before the validator sums text across runs.
      const run=e.path.match(/\w+/g).reduce((node,key)=>node[key],document)
      tooLarge=run.length>limits.text
    }
    requireThat(false,tooLarge?413:422,'서식 문서 검증 실패 ('+e.code+')')
  }
}

export function snapshot(row,v2){
  const {id,rev,title,tags,updated,kind,body,payload}=row
  const meta={id,rev,title,tags,updated}
  if(!v2){
    requireThat(kind==='markdown',409,'서식 문서입니다. 지원되는 클라이언트로 열어 주세요.')
    return {...meta,body}
  }
  const content=kind==='markdown'?{kind,source:body}:supported(row)?
    {kind,document:JSON.parse(payload)}:{kind,schemaVersion:row.schema_version,readOnly:true,payload}
  return row.assets?{...meta,content,assets:row.assets}:{...meta,content}
}
