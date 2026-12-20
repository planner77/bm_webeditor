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
