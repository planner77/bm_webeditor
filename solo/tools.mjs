import {randomBytes} from 'node:crypto'
import {decode,markdownBlocks,plain} from './dist/codec.mjs'
import {fields,positive,requireThat,valid} from './protocol.mjs'
import {description} from './context.mjs'
import {definitions} from './tool-schema.mjs'

const ref=()=>randomBytes(16).toString('base64url')
const invalid=()=>requireThat(false,502,'모델의 조회 요청을 처리할 수 없습니다. 범위를 다시 선택하세요.')
const ensure=ok=>{if(!ok)invalid()}
const bytes=value=>Buffer.byteLength(JSON.stringify(value))

function richBlocks(blocks){
  const out=[]
  function visit(b){
    if(b.type==='list')b.items.forEach(i=>i.blocks.forEach(visit))
    else if(b.type==='quote')b.blocks.forEach(visit)
    else if(!['image','attachment','tableRef'].includes(b.type)){
      const item={type:b.type,level:b.level,text:plain([b])}
      // Headings in a table share its reference. A block read never splits cells.
      if(b.type==='table')item.headings=b.rows.flatMap(row=>row.cells
        .toSorted((a,b)=>a.col-b.col).flatMap(cell=>richBlocks(cell.blocks).filter(v=>v.type==='heading')))
      out.push(item)
    }
  }
  blocks.forEach(visit)
  return out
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
  fields(request.retrieval,['documents','search'])
  requireThat(Array.isArray(documents)&&documents.length<=10&&typeof search==='boolean')
  const ids=new Set()
  for(const d of documents){
    fields(d,['id','rev'])
    requireThat(positive(d.id)&&positive(d.rev)&&!ids.has(d.id))
    ids.add(d.id)
  }
  requireThat(policy&&read&&(!search||(policy.search&&documents.length)),422,'저장본 조회를 사용할 수 없습니다. 기본 제안으로 다시 요청하세요.')
  const parts=request.context?.schemaParts??[]
  const tools=definitions(parts,request.retrieval,policy.limit)
  requireThat(tools.length,422,'조회할 저장본이나 구조를 선택하세요.')
  function current(includeBody=false){
    authorize()
    return read(documents,includeBody)
  }
  const approved=current().map(({title,rev})=>({docRef:ref(),title,rev}))
  const byRef=new Map(approved.map((d,i)=>[d.docRef,i]))
  const issued=new Map(),calls=new Set(),seen=new Set(),sources=new Map()
  const cache=new Map()
  let remaining=65536,truncated=false
  function blocks(row,index){
    if(!cache.has(index))cache.set(index,row.kind==='markdown'?markdownBlocks(row.body):richBlocks(JSON.parse(row.payload).blocks))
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
  function lookup(name,args){
    if(name==='get_site_schema'||name==='get_document_schema'){
      const part=args.part??'site'
      return [{part,schemaVersion:1,description:description(part,request.context.kind)}]
    }
    if(name==='search_documents'){
      const rows=current(true)
      const hits=[]
      const sorted=rows.map((row,i)=>({row,i})).sort((a,b)=>b.row.updated-a.row.updated||b.row.id-a.row.id)
      for(const {row,i} of sorted){
        const {docRef,rev}=approved[i]
        function hit(field,text,order){
          const pos=text.indexOf(args.query)
          if(pos<0)return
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
    const {rev}=approved[index],all=blocks(read([documents[index]],true)[0],index)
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
    for(const item of result.items)if(item.docRef)sources.set(item.docRef,approved[byRef.get(item.docRef)])
    if(policy.log)console.info({name,status:'ok',ms:Date.now()-start,count:result.items.length})
    return pair()
  }
  return {tools,approved,current,execute,summary:()=>({sources:[...sources.values()],truncated})}
}
