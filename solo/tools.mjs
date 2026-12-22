import {randomBytes} from 'node:crypto'
import {decode,markdownBlocks,plain,numbers} from './dist/codec.mjs'
import {fields,positive,requireThat,valid} from './protocol.mjs'
import {description} from './context.mjs'
import {createRelated} from './related.mjs'
import {definitions} from './tool-schema.mjs'

const ref=()=>randomBytes(16).toString('base64url')
const invalid=()=>requireThat(false,502,'모델의 조회 요청을 처리할 수 없습니다. 범위를 다시 선택하세요.')
const ensure=ok=>{if(!ok)invalid()}
const bytes=value=>Buffer.byteLength(JSON.stringify(value))

function richBlocks(blocks,images=false,order=numbers(blocks)){
  const out=[]
  function visit(b){
    if(b.type==='list')b.items.forEach(i=>i.blocks.forEach(visit))
    else if(b.type==='quote')b.blocks.forEach(visit)
    else if(images&&b.type==='image'){
      const text=[b.alt,b.caption].filter(Boolean).join(' ')
      if(text)out.push({type:'image',text})
    }
    else if(!['image','attachment','tableRef'].includes(b.type)){
      const item={type:b.type,level:b.level,text:plain([b],order)}
      // Headings in a table share its reference. A block read never splits cells.
      if(b.type==='table')item.table={rows:b.rows.length,columns:b.columns.length,
        merges:b.rows.reduce((total,r)=>total+r.cells.filter(c=>c.rowspan>1||c.colspan>1).length,0)}
      if(b.type==='table')item.headings=b.rows.flatMap(row=>row.cells
        .toSorted((a,b)=>a.col-b.col).flatMap(cell=>richBlocks(cell.blocks,false,order).filter(v=>v.type==='heading')))
      out.push(item)
      if(images&&b.type==='table'){
        for(const row of b.rows)for(const cell of row.cells.toSorted((a,b)=>a.col-b.col)){
          for(const entry of richBlocks(cell.blocks,true,order))if(entry.type==='image')out.push(entry)
        }
      }
    }
  }
  blocks.forEach(visit)
  return out
}

export function documentBlocks(row,images=false){
  return row.kind==='markdown'?markdownBlocks(row.body):richBlocks(JSON.parse(row.payload).blocks,images)
}

export function openEvidence(read,pin,order){
  const row=read([pin],true)[0]
  const blocks=documentBlocks(row,pin.images)
  requireThat(order===-1||blocks[order],409,'근거가 변경되었습니다.')
  return {title:row.title,rev:row.rev,order,
    heading:blocks.slice(0,order+1).findLast(b=>b.type==='heading')?.text,
    text:order<0?(pin.field==='tags'?row.tags:row.title):blocks[order].text}
}

function checkArguments(spec,args){
  ensure(args&&typeof args==='object'&&!Array.isArray(args))
  const keys=Object.keys(spec.properties)
  ensure(Object.keys(args).length===keys.length)
  for(const key of keys){
    const v=args[key],rule=spec.properties[key]
    ensure(Object.hasOwn(args,key))
    if(rule.enum)ensure(rule.enum.includes(v))
    else if(rule.type==='integer')ensure(Number.isSafeInteger(v)&&v>=rule.minimum&&v<=(rule.maximum??Number.MAX_SAFE_INTEGER))
    else if(rule.type==='array')ensure(Array.isArray(v)&&v.length&&v.length<=rule.maxItems&&
      v.length===new Set(v).size&&v.every(x=>valid(x,22)&&new RegExp(rule.items.pattern).test(x)))
    else if(rule.pattern)ensure(valid(v,22)&&new RegExp(rule.pattern).test(v))
    else ensure(valid(v,rule.maxLength)&&v.trim())
  }
  return JSON.stringify(keys.map(key=>args[key]))
}

export function retrievalSession(policy,request,read,authorize){
  const {documents,search}=request.retrieval??{}
  fields(request.retrieval,['documents','search','extended','related','images'])
  const {extended=false}=request.retrieval
  const {related=false,images=false}=request.retrieval
  requireThat(typeof extended==='boolean'&&typeof related==='boolean'&&typeof images==='boolean')
  requireThat((!related||extended&&search)&&(!images||related))
  requireThat(Array.isArray(documents)&&documents.length<=10&&typeof search==='boolean')
  const ids=new Set()
  for(const d of documents){
    fields(d,extended?['id','rev','version']:['id','rev'])
    if('version' in d)requireThat(positive(d.version)&&d.version<d.rev)
    requireThat(positive(d.id)&&positive(d.rev)&&!ids.has(d.id))
    ids.add(d.id)
  }
  requireThat(policy&&read&&(!search||(policy.search&&documents.length)),422,'저장본 조회를 사용할 수 없습니다. 기본 제안으로 다시 요청하세요.')
  const parts=request.context?.schemaParts??[]
  const tools=definitions(parts,request.retrieval,policy.limit)
  requireThat(tools.length,422,'조회할 저장본이나 구조를 선택하세요.')
  function current(includeBody=false){
    authorize()
    const result=read(documents.map(({id,rev})=>({id,rev})),includeBody)
    const past=documents.filter(d=>d.version)
    if(past.length)read(past)
    return result
  }
  const approved=current().map(({title,rev},i)=>({docRef:ref(),title,rev,...documents[i].version?{past:documents[i].version}:{}}))
  const byRef=new Map(approved.map((d,i)=>[d.docRef,i]))
  const issued=new Map(),calls=new Set(),seen=new Set(),sources=new Map()
  const cache=new Map(),evidence=new Map()
  let remaining=65536,truncated=false
  function blocks(row,index){
    if(!cache.has(index))cache.set(index,documentBlocks(row))
    return cache.get(index)
  }
  function issue(index,order){
    const block=cache.get(index)[order]
    if(!block.blockRef){
      block.blockRef=ref()
      issued.set(block.blockRef,{index,order})
    }
    return block.blockRef
  }
  const indexer=related?createRelated():null
  function lookup(name,args){
    if(name==='get_related_documents'){
      const docs=current(true).map((row,i)=>({
        ...approved[i],blocks:images?documentBlocks(row,true):blocks(row,i)
      }))
      {
        indexer.sync(docs)
        const hits=indexer.search(args.query,args.limit)
        if(docs.some(d=>d.blocks.length>256||d.blocks.reduce((n,b)=>n>12000||b.text.length>24000?12001:n+Array.from(b.text).length,
          Array.from(d.title).length)>12000))
          truncated=true
        return hits
      }
    }
    if(name==='get_site_schema'||name==='get_document_schema'){
      const part=args.part??'site'
      return [{part,schemaVersion:1,description:description(part,request.context.kind)}]
    }
    if(name==='get_document_tree'){
      const rows=current()
      return rows.slice(args.offset,args.offset+args.limit+1).map((row,n)=>({
        ...approved[args.offset+n],parent:approved[rows.findIndex(d=>d.id===row.parent)]?.docRef??null}))
    }
    if(name==='search_documents'){
      const rows=current(true)
      const hits=[],offset=args.offset??0
      let skip=offset
      const sorted=rows.map((row,i)=>({row,i})).sort((a,b)=>b.row.updated-a.row.updated||b.row.id-a.row.id)
      for(const {row,i} of sorted){
        const {docRef,rev}=approved[i]
        function hit(field,text,order){
          const pos=text.indexOf(args.query)
          if(pos<0||skip-->0)return
          const excerpt=Array.from(text.slice(pos,pos+320)).slice(0,160).join('')
          hits.push({docRef,rev,field,excerpt,...order===undefined?{}:{blockRef:issue(i,order)}})
        }
        hit('title',row.title)
        hit('tags',row.tags)
        if(hits.length>args.limit)break
        for(const [n,b] of blocks(row,i).entries()){
          hit('body',b.text,n)
          if(hits.length>args.limit)break
        }
        if(hits.length>args.limit)break
      }
      return hits
    }
    const {docRef}=args,index=byRef.get(docRef)
    ensure(index!==undefined)
    const {rev}=approved[index],pin=documents[index]
    const all=blocks(read([{id:pin.id,rev}],true)[0],index)
    const end=args.offset+args.limit+1
    const past=()=>documentBlocks(read([pin],true)[0])
    if(name==='get_document_version'){
      ensure(args.version===rev||args.version===pin.version)
      return (args.version===rev?all:past()).slice(args.offset,end).map(({type,text},i)=>({
        docRef,rev:args.version,order:args.offset+i,type,text}))
    }
    if(name==='compare_versions'){
      ensure(pin.version)
      const previous=past(),diff=[]
      let skip=args.offset
      for(let order=0;order<Math.max(all.length,previous.length);order++){
        const a=previous[order],b=all[order]
        if(a?.type===b?.type&&a?.text===b?.text&&a?.level===b?.level&&JSON.stringify(a?.table)===JSON.stringify(b?.table))continue
        if(skip-->0)continue
        const show=v=>v?{type:v.type,text:v.text,level:v.level,table:v.table}:null
        diff.push({docRef,rev,past:pin.version,order,before:show(a),after:show(b)})
        if(diff.length>args.limit)break
      }
      return diff
    }
    if(name==='get_table_schema'){
      return all.flatMap((b,order)=>{
        if(b.type!=='table')return []
        const lines=b.text.split('\n')
        return [{docRef,rev,order,...b.table??{rows:lines.length,columns:lines[0].split('\t').length,merges:0}}]
      }).slice(args.offset,end)
    }
    if(name==='get_document_blocks'){
      return args.blockRefs.map(key=>{
        const item=issued.get(key)
        ensure(item?.index===index)
        const {type,text}=all[item.order]
        return {docRef,rev,blockRef:key,order:item.order,type,text}
      }).sort((a,b)=>a.order-b.order)
    }
    const sections=[]
    for(const [n,b] of all.entries()){
      if(b.headings?.length){
        for(const h of b.headings)sections.push({docRef,rev,level:h.level,title:h.text,blockRefs:[issue(index,n)]})
        continue
      }
      if(!sections.length||b.type==='heading'||sections.at(-1).blockRefs.length===policy.limit){
        sections.push({docRef,rev,level:b.level??0,title:b.type==='heading'?b.text:'',blockRefs:[]})
      }
      sections.at(-1).blockRefs.push(issue(index,n))
      if(sections.length>args.offset+args.limit)break
    }
    return sections.slice(args.offset)
  }
  function execute(call,fit=()=>true){
    const start=Date.now()
    const {id,type,function:fn}=call??{}
    ensure(type==='function'&&typeof id==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(id)&&!calls.has(id))
    const spec=tools.find(t=>t.function.name===fn?.name)?.function
    ensure(spec&&valid(fn.arguments,4096))
    const name=spec.name
    let args
    try{args=decode(Buffer.from(fn.arguments))}catch{invalid()}
    const key=name+checkArguments(spec.parameters,args)
    ensure(!seen.has(key))
    calls.add(id);seen.add(key)
    current()
    const found=lookup(name,args)
    const result={items:[],truncated:false}
    const assistant={role:'assistant',content:null,tool_calls:[{id,type,function:{name,arguments:JSON.stringify(args)}}]}
    const pair=()=>[assistant,{role:'tool',tool_call_id:id,content:JSON.stringify(result)}]
    for(const item of found){
      if(result.items.length===(args.limit??policy.limit))break
      result.items.push(item)
      if(bytes(result)>Math.min(16384,remaining)||!fit(pair())){
        result.items.pop()
        break
      }
    }
    requireThat(!found.length||result.items.length,413,'조회 결과가 큽니다. 더 작은 범위를 선택하세요.')
    result.truncated=result.items.length<found.length
    truncated||=result.truncated
    remaining-=bytes(result)
    requireThat(remaining>=0,413,'조회 한도를 초과했습니다.')
    for(const item of result.items){
      if(!item.docRef)continue
      const index=byRef.get(item.docRef)
      if(!extended){sources.set(item.docRef,approved[index]);continue}
      const {id,rev}=documents[index]
      const orders=item.blockRefs?.map(r=>issued.get(r).order)??[item.order??issued.get(item.blockRef)?.order??-1]
      for(const order of orders){
        function cite(version){
          const sourceKey=[index,version].join('/')
          if(!sources.has(sourceKey)){
            const [{title}]=read([{id,rev,version}])
            sources.set(sourceKey,{docRef:item.docRef,title,rev:version})
          }
          const pin={id,rev,version,field:item.field,images:images&&name==='get_related_documents'}
          const key=[sourceKey,order,pin.field,pin.images].join('/')
          if(!evidence.has(key)){
            if(evidence.size<50)evidence.set(key,{pin,order})
            else truncated=true
          }
        }
        if(name==='compare_versions'&&item.before)cite(item.past)
        if(name!=='compare_versions'||item.after)cite(item.rev)
      }
    }
    if(policy.log)console.info({name,status:'ok',ms:Date.now()-start,count:result.items.length})
    return pair()
  }
  return {tools,approved,current,execute,dispose:()=>indexer?.clear(),summary:()=>({sources:[...sources.values()],truncated,...extended?{evidence:[...evidence.values()]}:{}})}
}
