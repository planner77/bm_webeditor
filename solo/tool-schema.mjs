// Only advertise capabilities approved for this request.
export function definitions(parts,retrieval,limit){
  const tools=[]
  function add(name,description,properties){
    tools.push({type:'function',function:{name,description,parameters:{
      type:'object',properties,required:Object.keys(properties),additionalProperties:false
    }}})
  }
  const ref={type:'string',pattern:'^[A-Za-z0-9_-]{22}$'}
  const count={type:'integer',minimum:1,maximum:limit}
  const allowed=parts.filter(k=>k!=='site')
  if(allowed.length)add('get_document_schema','선택한 구조 설명',{part:{type:'string',enum:allowed}})
  if(parts.includes('site'))add('get_site_schema','사이트 관계',{})
  if(retrieval.documents.length){
    add('get_document_outline','저장본의 제목과 블록 참조',{docRef:ref,offset:{type:'integer',minimum:0},limit:count})
    add('get_document_blocks','개요 또는 검색으로 받은 블록의 평문',{docRef:ref,
      blockRefs:{type:'array',items:ref,minItems:1,maxItems:limit,uniqueItems:true}})
    if(retrieval.extended){
      const offset={type:'integer',minimum:0,maximum:500000}
      add('get_document_tree','승인된 최신 저장본 사이의 상하 관계',{offset,limit:count})
      add('get_document_version','허용 버전의 블록과 위치',{docRef:ref,version:{type:'integer',minimum:1},offset,limit:count})
      if(retrieval.documents.some(d=>d.version))
        add('compare_versions','승인한 과거 버전과 최신본을 같은 순번의 블록별로 비교',{docRef:ref,offset,limit:count})
      add('get_table_schema','표의 행·열과 병합 개수',{docRef:ref,offset,limit:count})
      if(retrieval.related)add('get_related_documents','선택 문서에서 관련 문서와 근거 구간 검색',{
        query:{type:'string',minLength:1,maxLength:200},limit:count})
      if(retrieval.search)add('search_documents','허용 범위의 제목·태그·본문을 페이지 검색',{
        query:{type:'string',minLength:1,maxLength:200},offset,limit:count})
    }else if(retrieval.search)add('search_documents','허용 문서의 제목·본문·태그에서 문자 그대로 검색',{
      query:{type:'string',minLength:1,maxLength:200},limit:count})
  }
  return tools
}
