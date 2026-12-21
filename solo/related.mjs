// In-memory index for one approved retrieval session. Records contain extracted
// text and approved image descriptions only. Call sync before each search.
const INDEX_VERSION = 1
const DOCUMENTS = 10
const BLOCKS = 256
const DOCUMENT_POINTS = 12_000
const CHUNK_POINTS = 160
const CHUNK_STEP = 120
const QUERY_POINTS = 200
const segmenter = new Intl.Segmenter('und', {granularity:'word'})

function points(value, limit){
  return Array.from(value.slice(0,2*limit)).slice(0,limit)
}

function words(value){
  const folded=value.normalize('NFKC').toLowerCase().normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu,'$1').normalize('NFC')
  return new Set(Array.from(segmenter.segment(folded))
    .filter(token=>token.isWordLike).map(token=>token.segment))
}

function vector(tokens){
  const features=new Map()
  for(const token of tokens){
    const chars=Array.from(token)
    for(const n of [2,3]){
      for(let i=0;i+n<=chars.length;i++){
        const key=chars.slice(i,i+n).join('')
        features.set(key,n-1)
      }
    }
  }
  let squared=0
  for(const weight of features.values())squared+=weight*weight
  return {features,norm:Math.sqrt(squared)}
}

function cosine(query,field){
  if(!query.norm||!field?.norm)return 0
  let overlap=0
  for(const [feature,weight] of query.features)overlap+=weight*(field.features.get(feature)??0)
  return overlap/(query.norm*field.norm)
}

function chunks(title,blocks){
  const result=[]
  let remaining=DOCUMENT_POINTS
  function add(text,order){
    const chars=points(text,remaining)
    remaining-=chars.length
    for(let from=0;from<chars.length;from+=CHUNK_STEP){
      const excerpt=chars.slice(from,from+CHUNK_POINTS).join('')
      if(excerpt.trim())result.push({order,excerpt})
      if(from+CHUNK_POINTS>=chars.length)break
    }
  }
  add(title,-1)
  for(let order=0;order<Math.min(blocks.length,BLOCKS)&&remaining>0;order++){
    const block=blocks[order]
    if(typeof block?.text==='string'&&block.type!=='attachment'&&block.type!=='tableRef')add(block.text,order)
  }
  return result
}

function sameChunks(previous,next){
  return previous.length===next.length&&previous.every((a,i)=>a.order===next[i].order&&a.excerpt===next[i].excerpt)
}

function indexDocument(rev,source){
  const entries=source.map(chunk=>({...chunk,tokens:words(chunk.excerpt)}))
  try{
    for(const chunk of entries)chunk.vector=vector(chunk.tokens)
    return {version:INDEX_VERSION,rev,chunks:entries,vectorReady:true}
  }catch{
    for(const chunk of entries)delete chunk.vector
    return {version:INDEX_VERSION,rev,chunks:entries,vectorReady:false}
  }
}

function rank(index,tokens,query,limit){
  const hits=[]
  for(const [docRef,{rev,chunks}] of index){
    let best
    for(const {order,excerpt,tokens:terms,vector:field} of chunks){
      let matched=0
      for(const token of tokens)if(terms.has(token))matched++
      const lexical=matched/tokens.size
      const similarity=query?cosine(query,field):0
      if(!lexical&&similarity<0.22)continue
      const score=(lexical+0.55*similarity)*(order===-1?1.12:1)
      if(!best||score>best.score)best={docRef,rev,order,excerpt,score}
    }
    if(best)hits.push(best)
  }
  return hits.sort((a,b)=>b.score-a.score).slice(0,limit).map(({docRef,rev,order,excerpt})=>({docRef,rev,order,excerpt}))
}

export function createRelated(){
  let index=new Map()
  let vectorReady=true
  function clear(){index=new Map();vectorReady=true}
  function sync(records){
    const old=index
    const next=new Map()
    clear()
    if(!Array.isArray(records)||records.length>DOCUMENTS)throw RangeError('Invalid approved document count')
    for(const {docRef,rev,title,blocks} of records){
      if(typeof docRef!=='string'||!docRef||docRef.length>128||next.has(docRef)||
        !Number.isSafeInteger(rev)||rev<1||typeof title!=='string'||!Array.isArray(blocks))
        throw TypeError('Invalid approved document')
      const source=chunks(title,blocks)
      const entry=old.get(docRef)
      const prepared=entry?.version===INDEX_VERSION&&entry.rev===rev&&entry.vectorReady&&sameChunks(entry.chunks,source)?entry:
        indexDocument(rev,source)
      next.set(docRef,prepared)
    }
    index=next
    vectorReady=Array.from(next.values()).every(entry=>entry.vectorReady)
  }
  function search(query,limit){
    if(typeof query!=='string'||!Number.isSafeInteger(limit)||limit<1)return []
    const tokens=words(points(query,QUERY_POINTS).join(''))
    if(!tokens.size)return []
    try{
      return rank(index,tokens,vectorReady?vector(tokens):null,Math.min(limit,DOCUMENTS))
    }catch{
      return rank(index,tokens,null,Math.min(limit,DOCUMENTS))
    }
  }
  return {sync,search,clear}
}
