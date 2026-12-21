import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import {test} from 'node:test'
import {createRelated} from '../../related.mjs'
import {documents,positives,negatives} from './related.fixture.mjs'

const segmenter=new Intl.Segmenter('und',{granularity:'word'})

function words(text){
  return new Set([...segmenter.segment(
    text.normalize('NFKC').toLowerCase().normalize('NFD').replace(/(\p{Script=Latin})\p{M}+/gu,'$1').normalize('NFC')
  )].filter(part=>part.isWordLike).map(part=>part.segment))
}

// Independent lexical reference for the same fixture and source windows.
function keywordBaseline(){
  const corpus=documents.map(({docRef,rev,title,blocks})=>{
    const entries=[title,...blocks.map(block=>block.text)].flatMap((text,i)=>{
      const chars=Array.from(text)
      const excerpts=[]
      for(let offset=0;offset<chars.length;offset+=120){
        const excerpt=chars.slice(offset,offset+160).join('')
        excerpts.push({docRef,rev,order:i-1,excerpt,terms:words(excerpt)})
        if(offset+160>=chars.length)break
      }
      return excerpts
    })
    return entries
  })
  return query=>{
    const queryWords=words(query)
    return corpus.flatMap(entries=>{
      let best
      for(const {terms,...entry} of entries){
        const hits=[...queryWords].filter(word=>terms.has(word)).length
        if(!hits)continue
        const score=hits/queryWords.size*(entry.order===-1?1.12:1)
        if(!best||score>best.score)best={...entry,score}
      }
      return best?[best]:[]
    }).sort((a,b)=>b.score-a.score).slice(0,3).map(({score,...item})=>item)
  }
}

function quality(search){
  const total={recall:0,mrr:0,evidence:0}
  const misses=[]
  for(const {query,refs,evidence,needle} of positives){
    const hits=search(query)
    const rank=hits.findIndex(hit=>refs.includes(hit.docRef))+1
    const recall=hits.filter(hit=>refs.includes(hit.docRef)).length/refs.length
    const first=hits[0]
    const correct=!!first&&first.rev===1&&first.excerpt.includes(needle)&&
      evidence.some(([ref,order])=>ref===first.docRef&&order===first.order)
    total.recall+=recall
    total.mrr+=rank?1/rank:0
    total.evidence+=Number(correct)
    if(recall<1||rank!==1||!correct)misses.push({query,rank,recall,correct})
  }
  return {...Object.fromEntries(Object.entries(total).map(([key,value])=>[key,value/positives.length])),misses}
}

function p95(samples){
  return samples.toSorted((a,b)=>a-b)[Math.ceil(samples.length*.95)-1]
}

test('related v1 fixed multilingual benchmark: keyword baseline and hybrid',()=>{
  const corpus=createRelated()
  corpus.sync(documents)
  const searches={keyword:keywordBaseline(),hybrid:query=>corpus.search(query,3)}
  const keyword=quality(searches.keyword)
  const hybrid=quality(searches.hybrid)
  const queries=[...positives.map(test=>test.query),...negatives]
  for(const query of negatives)assert.deepEqual(searches.hybrid(query),[],query)
  for(let i=0;i<5;i++)for(const query of queries)for(const fn of Object.values(searches))fn(query)
  const latency={keyword:[],hybrid:[]}
  const cpuUs={keyword:0,hybrid:0}
  const bytes={keyword:0,hybrid:0}
  for(let i=0;i<50;i++){
    for(const key of i%2?['hybrid','keyword']:['keyword','hybrid']){
      const cpu=process.cpuUsage()
      for(const query of queries){
        const start=performance.now()
        const result=searches[key](query)
        latency[key].push(performance.now()-start)
        bytes[key]+=Buffer.byteLength(JSON.stringify(result))
      }
      const delta=process.cpuUsage(cpu)
      cpuUs[key]+=delta.system+delta.user
    }
  }
  const searchP95Ms=Object.fromEntries(Object.entries(latency).map(([key,values])=>[key,p95(values)]))
  const cpuMsPerQuery=Object.fromEntries(Object.entries(cpuUs).map(([key,us])=>[key,us/1000/(50*queries.length)]))
  for(let i=0;i<2;i++)createRelated().sync(documents)
  const sync=[]
  for(let i=0;i<20;i++){
    const fresh=createRelated()
    const start=performance.now()
    fresh.sync(documents)
    sync.push(performance.now()-start)
  }
  const initialSyncP95Ms=p95(sync)
  console.log(JSON.stringify({keyword,hybrid,searchP95Ms,cpuMsPerQuery,initialSyncP95Ms,bytes,
    queries:queries.length,rounds:50,externalCalls:0}))
  for(const [key,min] of Object.entries({recall:.85,mrr:.75,evidence:.75})){
    assert.ok(hybrid[key]>=min&&hybrid[key]>=keyword[key],key)
  }
  assert.ok(hybrid.recall-keyword.recall>=.05,'recall improvement')
  assert.ok(searchP95Ms.hybrid<=20&&searchP95Ms.hybrid<=3*searchP95Ms.keyword+2,'search p95')
  assert.ok(cpuMsPerQuery.hybrid<=5,'CPU cost')
  assert.ok(initialSyncP95Ms<=250,'initial index p95')
})

test('approved snapshot, revision, excerpt limits and revocation',()=>{
  const index=createRelated()
  const record={docRef:'only',rev:1,title:'Current',blocks:[
    {type:'attachment',text:'xqfp'}, {type:'tableRef',text:'zzkx'},
    {type:'paragraph',text:'👩‍💻'.repeat(101)+' moonstone lighthouse'},
    {type:'image',text:'neutron portrait'},
    {type:'table',text:'Safety | archived'}]}
  index.sync([record])
  const picture=index.search('neutron portrait',3)
  assert.deepEqual(picture,[{docRef:'only',rev:1,order:3,excerpt:'neutron portrait'}])
  for(const query of ['xqfp','zzkx'])assert.deepEqual(index.search(query,10),[])
  const later=index.search('moonstone lighthouse',100)[0]
  assert.deepEqual(Object.keys(later),['docRef','rev','order','excerpt'])
  assert.equal(later.order,2)
  assert.ok(later.excerpt.includes('moonstone lighthouse'))
  assert.ok(Array.from(later.excerpt).length<=160)
  assert.ok(later.excerpt.isWellFormed())
  index.sync([{...record,blocks:record.blocks.map(block=>block.type==='image'?{...block,text:''}:block)}])
  assert.deepEqual(index.search('neutron portrait',1),[])
  index.sync([{...record,rev:2,blocks:[{type:'paragraph',text:'cerulean fog'}]}])
  assert.deepEqual(index.search('moonstone lighthouse',1),[])
  assert.deepEqual(index.search('cerulean',1),[{docRef:'only',rev:2,order:0,excerpt:'cerulean fog'}])
  index.sync([])
  assert.deepEqual(index.search('cerulean',1),[])
  index.sync([record])
  assert.throws(()=>index.sync([record,record]),TypeError)
  assert.deepEqual(index.search('neutron',1),[])
  index.sync([record])
  index.clear()
  assert.deepEqual(index.search('neutron',1),[])
})

test('exact lexical fallback after vector failure and incremental reindex',t=>{
  const index=createRelated()
  index.sync(documents)
  const fallback=t.mock.method(Math,'sqrt',()=>{throw Error('vector unavailable')})
  assert.deepEqual(index.search('certificate rotation',3),keywordBaseline()('certificate rotation'))
  index.sync(documents)
  // An unchanged approved corpus reuses its index without vectorizing new chunks.
  assert.equal(fallback.mock.callCount(),1)
  const changed={...documents[0],rev:2,title:'Foghorn'}
  index.sync([changed,...documents.slice(1)])
  assert.equal(index.search('Foghorn',1)[0].rev,2)
  fallback.mock.restore()
  // A partially built vector generation stays in lexical mode until rebuilt.
  assert.deepEqual(index.search('certificat rotaton',3),[])
  index.sync([changed,...documents.slice(1)])
  assert.equal(index.search('certificat rotaton',3)[0].docRef,'ca')
})

test('request bounds preserve original ordinals and deterministic document ties',()=>{
  const index=createRelated()
  const blocks=Array.from({length:256},()=>({type:'paragraph',text:''}))
  blocks[255]={type:'paragraph',text:'alabaster'}
  blocks.push({type:'paragraph',text:'zxqv'})
  const record={docRef:'a',rev:7,title:'word',blocks}
  index.sync([record,{...record,docRef:'b'}])
  assert.deepEqual(index.search('alabaster',100).map(({docRef,order})=>[docRef,order]),[['a',255],['b',255]])
  assert.deepEqual(index.search('zxqv',1),[])
  assert.deepEqual(index.search('a '.repeat(101)+'alabaster',1),[])
  assert.deepEqual(index.search('alabaster',0),[])
  assert.throws(()=>index.sync(Array.from({length:11},(_,i)=>({...record,docRef:String(i)}))),RangeError)
  assert.deepEqual(index.search('alabaster',1),[])
})
