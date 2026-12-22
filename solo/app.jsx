import {plain} from './document/views/index.mjs'
import {api,key,workspace} from './editor/start.mjs'
import {shortDate as date,characterCount} from './editor/labels.mjs'
import {useScreen} from './editor/screen.jsx'
import {importFile,download,sendImage} from './editor/files.mjs'
import {paragraph,uid} from './editor/table.mjs'
import {markdownSelection,around} from './editor/selection.mjs'
import {markdownScope,parseProposal,replaceMarkdown,textareaValue,textareaEdit,proposalError,staleProposal} from './editor/proposal.mjs'
import {Assistant} from './editor/assistant.jsx'
import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {version} from './package.json'

// esbuild bundles these modules locally. Initialize them only on first use.
const markdown=()=>require('./document/markdown/index.mjs')
function Surface(props){
  const {Surface:Editor}=require('./editor/surface.jsx')
  return <Editor {...props}/>
}
function Outline(props){
  const {Outline:Panel}=require('./editor/surface.jsx')
  return <Panel {...props}/>
}
function Display(props){
  const {Display:View}=require('./editor/surface.jsx')
  return <View {...props}/>
}
const draftWarning='미보존 변경 · 창을 닫으면 유실될 수 있습니다.'
const tags=s=>s.split(',').map(v=>v.trim()).filter(Boolean)
const brand=<strong className="brand"><b>BM</b> Solo <small>v{version}</small></strong>
function Page({doc,inertLinks=false,owner=false}){
  const Markdown=require('react-markdown').default
  const gfm=require('remark-gfm').default
  return <article><h1>{doc.title}</h1>{doc.display||doc.content?.document?<Display owner={owner} blocks={doc.display||doc.content.document.blocks}/>:<Markdown skipHtml remarkPlugins={[gfm]} components={{
    img:({alt})=><span>{alt}</span>,
    a:({href,children})=>!inertLinks&&/^https?:\/\//i.test(href)?<a href={href} target="_blank" rel="noreferrer">{children}</a>:<span>{children}</span>
  }}>{doc.body??doc.content?.source}</Markdown>}</article>
}
function Shared({token}){
  const [doc,set]=useState(null), [msg,notice]=useState('문서를 불러오는 중…')
  useEffect(()=>{api('read',{key:token}).then(set).catch(e=>notice(e.message))},[token])
  const root=useRef(),composing=useRef(false)
  const [outline,toggle]=useState(false)
  const screen=useScreen(root,true,composing,notice)
  return <main ref={root} className={'public '+(screen.wide?'wide':'')}>{brand}<hr/>{doc?<>
    <small>공유 문서 · 읽기 전용 · v{doc.rev} · {date(doc.updated)}</small>
    <nav><button aria-pressed={outline} onClick={()=>toggle(!outline)}>개요</button>{screen.controls}</nav>
    {msg.includes('거절')&&<p>{msg}</p>}
    {outline&&<Outline root={root} title={doc.title} preview composing={composing}/>}<Page doc={doc}/>
  </>:<p>{msg}</p>}</main>
}
function Opening(){
  const [slow,show]=useState(false)
  useEffect(()=>{
    const timer=setTimeout(()=>show(true),400)
    return ()=>clearTimeout(timer)
  },[])
  return slow?<p role="status">문서함을 여는 중…</p>:null
}
function Login({done,reason}){
  const [error,fail]=useState('')
  return <form className="login" onSubmit={async e=>{
    e.preventDefault()
    try{await api('login',{password:e.target.password.value});done()}catch(e){fail(e.message)}
  }}>{brand}<h1>내 문서함 열기</h1><label>소유자 비밀번호<input autoFocus required type="password" autoComplete="current-password" name="password"/></label>
  <button className="primary">로그인</button><p role="alert">{error||reason}</p></form>
}
function Modal({title,close,children}){
  const ref=useRef()
  // Close before React detaches the dialog so the browser can restore focus.
  React.useLayoutEffect(()=>{const el=ref.current;el.showModal();return ()=>el.close()},[])
  return <dialog ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();close()}}>
    <header><strong>{title}</strong><button onClick={close} aria-label="닫기">×</button></header>{children}
  </dialog>
}
const fresh=parent=>({title:'',body:'',tags:'',parent})
function createNew(parent,kind='rich'){
  const content=kind==='markdown'?{kind,source:''}:
    {kind,document:{format:'bm.document',schemaVersion:1,blocks:[paragraph('')]}}
  return {...fresh(parent),content}
}
const unpack=d=>({...d,body:d.content?.source??d.body??''})
const session=id=>({session:uid(),draftKey:id?'doc_'+id:'new_'+uid(),seq:0,start:0})
// Let the textarea own typing and undo. Only replace its value for external edits
// (open, restore, toolbar, AI). The state still holds the exact saved Markdown.
function MarkdownField({field,proposalField,text,hidden,busy,onEdit}){
  const seen=useRef(),applying=useRef()
  const history=useRef({undo:new Map(),redo:new Map()})
  React.useLayoutEffect(()=>{
    if(seen.current!==text){
      field.current.value=text
      // Assigning value moves the caret to EOF. Only reset a newly opened
      // editor so first focus does not scroll through the entire document.
      if(seen.current===undefined)field.current.setSelectionRange(0,0)
      else history.current={undo:new Map(),redo:new Map()}
      seen.current=text
    }
  },[field,text])
  React.useLayoutEffect(()=>{
    proposalField.current=plan=>{
      const el=field.current,source=seen.current
      if(el.value!==textareaValue(source))return false
      const {start,end,replacement,after}=textareaEdit(source,plan)
      const previous=[el.selectionStart,el.selectionEnd,el.selectionDirection]
      el.focus()
      el.setSelectionRange(start,end)
      applying.current={source,next:plan.next,expected:after}
      try{
        document.execCommand(replacement?'insertText':'delete',false,replacement)
        if(el.value===after)return true
        el.setSelectionRange(...previous)
        return false
      }finally{applying.current=null}
    }
    return ()=>{proposalField.current=null}
  },[field,proposalField])
  return <textarea ref={field} hidden={hidden} disabled={busy} aria-label="본문" maxLength={500000}
    placeholder="Markdown으로 작성하세요. 제목, 목록, 표를 넣고 미리보기에서 확인할 수 있습니다."
    onChange={e=>{
      const input=e.nativeEvent.inputType,value=e.target.value
      const {undo,redo}=history.current
      const planned=applying.current
      if(planned?.expected===value){
        undo.set(textareaValue(planned.source),planned.source)
        redo.set(value,planned.next)
        for(const versions of [undo,redo])if(versions.size>10)versions.delete(versions.keys().next().value)
        seen.current=planned.next
      }else{
        seen.current=(input==='historyUndo'?undo.get(value)??redo.get(value):input==='historyRedo'?redo.get(value)??undo.get(value):undefined)??value
      }
      onEdit({body:seen.current})
    }}/>
}

function Divider({width,resize}){
  const drag=useRef()
  const maximum=()=>Math.max(240,Math.min(420,Math.floor(innerWidth*.4)))
  const [max,update]=useState(maximum)
  useEffect(()=>{
    const adjust=()=>update(maximum())
    window.addEventListener('resize',adjust)
    return ()=>window.removeEventListener('resize',adjust)
  },[])
  width=Math.min(width,max)
  const limit=n=>resize(Math.max(240,Math.min(max,n)))
  return <div className="divider" role="separator" tabIndex={0} aria-label="패널 너비" aria-orientation="vertical"
    title="끌어서 너비 조절 · 두 번 클릭해 초기화" aria-valuemin={240} aria-valuemax={max}
    aria-valuenow={width} aria-valuetext={width+'픽셀'} onDoubleClick={()=>resize(268)}
    onPointerDown={e=>{
      if(e.button!==0||!e.isPrimary)return
      drag.current=e.clientX-e.currentTarget.previousElementSibling.offsetWidth
      e.currentTarget.setPointerCapture(e.pointerId)
    }}
    onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))limit(Math.round(e.clientX-drag.current))}}
    onKeyDown={e=>{
      const next={Home:240,End:420,ArrowLeft:width-4,ArrowRight:width+4}[e.key]
      if(typeof next==='number'){e.preventDefault();limit(next)}
    }}/>
}

function paths(live,exclude){
  const children=new Map()
  for(const d of live){
    if(!children.has(d.parent))children.set(d.parent,[])
    children.get(d.parent).push(d)
  }
  const result=new Map()
  function visit(parent,prefix){
    const counts=new Map()
    for(const {id,title} of children.get(parent)??[]){
      const n=(counts.get(title)??0)+1
      counts.set(title,n)
      if(id===exclude)continue
      const path=prefix+title+(n>1?' ('+n+')':'')
      result.set(id,path)
      visit(id,path+' › ')
    }
  }
  visit(null,'')
  return result
}
function destinations(live,exclude){
  return [...paths(live,exclude)].map(([id,path])=><option key={id} value={id}>{path}</option>)
}

const Documents=React.memo(function Documents({list,live,q,matches,tag,trash,folded,fold,filter,navigate,selected}){
  const byParent=new Map()
  for(const item of live){
    if(!byParent.has(item.parent))byParent.set(item.parent,[])
    byParent.get(item.parent).push(item)
  }
  const dragged=useRef(null)
  const [over,highlight]=useState()
  const labels=paths(live)
  function target(id){
    if(trash)return {}
    return {onDragOver:e=>{
      if(!dragged.current)return
      e.preventDefault()
      e.dataTransfer.dropEffect='move'
      highlight(id)
    },onDragLeave:e=>{if(!e.currentTarget.contains(e.relatedTarget))highlight(undefined)},
    'data-over':over===id||undefined,onDrop:e=>{
      e.preventDefault()
      const d=dragged.current
      dragged.current=null
      highlight(undefined)
      if(d)navigate.current.relocate(d,id)
    }}
  }
  function tree(items){
    return <ul>{items.map(d=>{
      const children=q||tag||trash?[]:(byParent.get(d.id)||[])
      const hidden=folded.includes(d.id)
      return <li key={d.id}><div {...target(d.id)} draggable={!trash}
        onDragStart={e=>{dragged.current=d;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('application/x-bm-document','move')}}
        onDragEnd={()=>{dragged.current=null;highlight(undefined)}} className={selected===d.id?'active':''}>
        {children.length?<button aria-label={d.title+' 하위 문서'} aria-expanded={!hidden} onClick={()=>fold(hidden?folded.filter(x=>x!==d.id):folded.concat(d.id))}>{hidden?'›':'⌄'}</button>:<span aria-hidden="true">{tags(d.tags).includes('폴더')?'·':'▤'}</span>}
        <button className="entry" data-folder={tags(d.tags).includes('폴더')||undefined}
          title={labels.get(d.id)??d.title} onClick={()=>navigate.current.open(d.id)}>{d.title}</button>
        {!trash&&<button className="more" aria-label={d.title+' 작업'} title="이동 및 하위 문서 만들기" onClick={()=>navigate.current.actions(d)}>⋯</button>}
      </div>{!hidden&&children.length>0&&tree(children)}</li>
    })}</ul>
  }
  const visible=list.filter(d=>!!d.trashed===trash&&(!matches||matches.includes(d.id))&&(!tag||tags(d.tags).includes(tag))&&(trash||q||tag||d.parent===null))
  return <>
      <section className="tree">{!trash&&<div className="root-drop" {...target(null)}>최상위</div>}{visible.length?tree(visible):<p>표시할 문서가 없습니다.</p>}</section>
      {!trash&&<section className="tags"><small>태그</small><div>{[...new Set(live.flatMap(d=>tags(d.tags)))].map(t=><button key={t} aria-pressed={tag===t} onClick={()=>filter(tag===t?'':t)}># {t}</button>)}</div></section>}
  </>
})

function Desk(){
  const [loginError,setLoginError]=useState('')
  const [login,auth]=useState(null),[ai,configure]=useState({}),[list,rows]=useState([]),[doc,set]=useState(()=>fresh(null))
  const [dirty,mark]=useState(false),[busy,wait]=useState(false),[error,fail]=useState(''),[note,tell]=useState('')
  const [q,search]=useState(''),[matches,found]=useState(null),[tag,filter]=useState(''),[trash,bin]=useState(false)
  const [preview,view]=useState(false),[panel,show]=useState(''),[history,versions]=useState([]),[old,inspect]=useState(null)
  const [link,url]=useState('')
  const pending=useRef(),capture=useRef()
  function openAI(){
    if(preview)return fail('작성 탭에서 전송할 본문을 다시 선택하세요.')
    if(composing.current||busy)return
    try{
      const range=rich?adapter.current.selection():markdownSelection(body.current,doc.body)
      const w=work.current,seq=w.seq,basis={rev:doc.rev??0,generation:seq}
      const full=rich?plain(content().document.blocks):doc.body
      capture.current={range,full,basis,valid:()=>work.current===w&&w.seq===seq&&!w.saving,
        scope:mode=>rich?adapter.current.proposalScope(mode==='selection'?range:null):
          markdownScope(doc.body,mode==='selection'?range:null),
        surrounding:()=>around(rich?adapter.current.contextBlocks():markdown().markdownBlocks(doc.body),range)}
      fail('');show('AI 도우미')
    }catch{fail('본문 크기와 선택 위치를 확인하고 다시 선택하세요.')}
  }
  async function applyProposal(saved,mode,proposal,selected){
    const dialog=root.current.querySelector('dialog[open]')
    const current=()=>saved===capture.current&&proposal.basis===saved.basis&&saved.valid()&&
      !composing.current&&!blocked&&!preview&&dialog?.open&&dialog===root.current.querySelector('dialog[open]')
    if(!current())throw Error(staleProposal)
    if(doc.id){
      const latest=await api('get',{id:doc.id})
      if(latest.rev!==saved.basis.rev||latest.trashed)throw Error(staleProposal)
    }
    if(!current())throw Error(staleProposal)
    const {operations}=parseProposal(proposal.answer,saved.scope(mode),saved.basis)
    if(!selected.length||selected.some(index=>!Number.isInteger(index)||index<0||index>=operations.length))throw Error(proposalError)
    const accepted=operations.filter((_,index)=>selected.includes(index))
    const next=rich?null:replaceMarkdown(doc.body,accepted)
    dialog.close()
    try{
      const applied=rich?adapter.current.applyProposal(accepted):proposalField.current(next)
      if(!applied)throw Error(proposalError)
    }catch(error){
      dialog.showModal()
      throw error
    }
    show('');view(false)
    if(rich)requestAnimationFrame(()=>adapter.current?.focus())
  }
  function closePanel(){
    if(busy&&!pending.current)return
    pending.current?.abort()
    show('');fail('');tell('')
    if(panel==='AI 도우미'&&rich&&capture.current?.range&&!preview){
      const saved=capture.current
      setTimeout(()=>{if(saved.valid())adapter.current?.focus()},0)
    }
  }
  function setAI({profiles,defaultProfileId,contextOptions}){configure({profiles,defaultProfileId,contextOptions})}
  const [paneWidth,resizePane]=useState(268)
  const [nav,menu]=useState(window.innerWidth>760),[folded,fold]=useState([])
  const body=useRef(),proposalField=useRef(),lock=useRef(false)
  const adapter=useRef(),root=useRef(),work=useRef(null),composing=useRef(false)
  if(!work.current)work.current=session()
  const outlineFold=useRef([])
  const [outline,toggle]=useState(false),[serial,bump]=useState(0),[drafts,showDrafts]=useState([])
  const [comparison,compare]=useState(null),[copy,review]=useState(null),[snapshot,display]=useState(null)
  const [ime,compose]=useState(false)
  const screen=useScreen(root,true,composing,fail)
  const rich=doc.content?.kind==='rich'
  const [broken,block]=useState(false)
  const blocked=doc.content?.readOnly||broken
  function content(){
    return rich?adapter.current.snapshot():{kind:'markdown',source:doc.body}
  }
  function change(){
    const {parent,title,tags,convert}=doc
    const value=content()
    const assets=referenced(doc.assets,value)
    return {parent,title,tags,content:value,assets,convert}
  }
  function referenced(assets,value){
    if(!assets?.length)return assets
    const ids=new Set()
    function walk(blocks){
      for(const b of blocks){
        if(b.assetId)ids.add(b.assetId)
        if(b.blocks)walk(b.blocks)
        b.items?.forEach(i=>walk(i.blocks))
        b.rows?.forEach(r=>r.cells.forEach(c=>walk(c.blocks)))
      }
    }
    walk(value.document.blocks)
    return assets.filter(a=>ids.has(a.id))
  }
  function file(){
    const {content,assets}=change()
    return {format:'bm.file',fileVersion:content.document?.schemaVersion??1,title:doc.title,tags:tags(doc.tags),content,assets:assets??[]}
  }
  function ticket(){
    const {draftKey,session,seq}=work.current
    return {draftKey,session,seq}
  }
  async function run(job){
    if(lock.current)return
    lock.current=true; wait(true);fail('');tell('')
    try{await job()}catch(e){
      if(e.status===401){show('');auth(false);setLoginError(dirty?'다시 로그인하면 현재 초안으로 돌아갑니다.':'')}
      else if(!login){auth(false);setLoginError(e.message)}
      fail(e.message)
    }finally{lock.current=false;wait(false)}
  }
  function replace(d){
    work.current=session(d.id)
    block(false)
    outlineFold.current=[]
    toggle(false);fail('');tell('');display(null);set(unpack(d));mark(false);show('');view(false);url('');inspect(null)
    if(window.innerWidth<=760)menu(false)
  }
  function edit(patch){
    if(panel==='AI 도우미'){pending.current?.abort();show('')}
    const w=work.current
    w.seq++
    w.start||=Date.now()
    w.requestId=uid()
    bump(n=>n+1)
    if(patch)set(d=>({...d,...patch}))
    mark(true);tell('');fail('')
  }
  useEffect(()=>{
    if(!login||!dirty||busy||ime||blocked)return
    const w=work.current,t=ticket()
    let active=true
    const current=()=>active&&w===work.current&&w.seq===t.seq&&!w.saving
    const timer=setTimeout(async()=>{
      if(!current()||composing.current||lock.current)return
      w.start=0
      tell('초안 보존 중…')
      try{
        const result=await api('draft',{ticket:t,baseRev:doc.rev??0,change:change()})
        if(current()&&result.seq===t.seq)tell('초안 보존됨')
      }catch{
        if(current())tell('서버 초안 미확인 · 창을 닫으면 유실될 수 있습니다.')
      }
    },Math.max(0,Math.min(2000,30000-(Date.now()-(w.start||Date.now())))))
    function retry(){if(current())bump(n=>n+1)}
    window.addEventListener('online',retry)
    return ()=>{active=false;clearTimeout(timer);window.removeEventListener('online',retry)}
  },[serial,dirty,busy,login,ime])
  async function recovery(){
    const values=await api('drafts')
    showDrafts(values)
    show('초안 복구')
  }
  async function recover(row,clone){
    if(!discard())return
    const id=clone||!row.baseRev?undefined:Number(row.draftKey.slice(4))
    const original=id?await api('get',{id}):fresh(null)
    if(id&&(original.rev!==row.baseRev||original.trashed))throw Error('기준 버전이 달라졌습니다. 별도 문서로 여세요.')
    const session=uid()
    if(!clone){
      const {draftKey,seq}=row
      await api('claim',{ticket:{session:row.session,draftKey,seq},session})
    }
    replace({...original,...row.change,...clone?{parent:null,convert:undefined}:{}})
    if(!clone)Object.assign(work.current,{session,draftKey:row.draftKey,seq:row.seq})
    edit()
  }
  async function refresh(){
    const all=await api('list')
    rows(all)
    return all
  }
  function start(){
    run(async()=>{
      if(dirty){
        // Reauthentication must leave the in-memory editor and its selection alone.
        setAI(await api('status'))
        await refresh()
      }else{
        const {list,first,draftCount,...settings}=await workspace()
        setAI(settings)
        rows(list)
        replace(first??createNew(null))
        if(draftCount)tell('서버 초안 '+draftCount+'개 · 더보기에서 복구하세요.')
      }
      auth(true)
    })
  }
  useEffect(start,[])
  useEffect(()=>{
    if(!login||!q.trim()){found(null);return}
    let active=true
    const t=setTimeout(()=>api('list',{q:q.trim()}).then(all=>{if(active)found(all.map(d=>d.id))}).catch(e=>{if(active)fail(e.message)}),180)
    return ()=>{active=false;clearTimeout(t)}
  },[login,q,list])
  function save(){
    if(!dirty||busy||doc.trashed||blocked||composing.current)return
    const w=work.current,t=ticket()
    run(async()=>{
      w.saving=true
      try{
        const input={...change(),id:doc.id,baseRev:doc.rev??0,requestId:w.requestId,ticket:t}
        const {saved:d,list}=doc.id?await api('sync',input):{saved:await api('create',input)}
        if(w!==work.current)return
        adapter.current?.saved(input.content?.document?.schemaVersion)
        w.draftKey='doc_'+d.id
        w.start=0
        if(w.seq===t.seq){
          set(unpack({...d,parent:doc.parent,assets:doc.assets??d.assets}));mark(false);tell('저장 완료')
        }else set(prev=>({...prev,id:d.id,rev:d.rev,convert:undefined}))
        if(list)rows(list)
        else await refresh()
      }catch(e){
        if(rich)adapter.current?.focus()
        else requestAnimationFrame(()=>body.current?.focus())
        throw e
      }finally{w.saving=false}
    })
  }
  useEffect(()=>{
    function key(e){
      if(!e.isComposing&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){
        e.preventDefault()
        if(login&&!panel&&!root.current?.querySelector('dialog[open]'))save()
      }
    }
    function warn(e){if(dirty){e.preventDefault();e.returnValue=true}}
    window.addEventListener('keydown',key);window.addEventListener('beforeunload',warn)
    return ()=>{window.removeEventListener('keydown',key);window.removeEventListener('beforeunload',warn)}
  })
  const live=React.useMemo(()=>list.filter(x=>!x.trashed),[list])
  const parents=React.useMemo(()=>destinations(live,doc.id),[live,doc.id])
  // Keep the current discard check even when the document tree did not change.
  const navigate=useRef()
  const [picture,describe]=useState(null)
  const [item,choose]=useState(null)
  React.useLayoutEffect(()=>{navigate.current={open,relocate,actions:d=>{if(!lock.current&&!composing.current){choose(d);fail('');show('문서 위치')}}}})
  // The owner request is already in flight. Mounting an autofocus login
  // form here lays out the wrong screen and steals focus on every reload.
  if(login===null)return <Opening/>
  if(!login&&!dirty)return <Login done={start} reason={loginError}/>
  const current=list.find(x=>x.id===doc.id)
  const shared=current?.expires>Date.now()
  const discard=()=>!composing.current&&(!dirty||confirm('미저장 변경을 닫을까요? 서버에 보존된 초안은 별도로 폐기할 수 있습니다.'))
  function open(id){
    if(discard())run(async()=>replace(await api('get',{id})))
  }
  function newDoc(parent,kind){if(!lock.current&&discard()){replace(createNew(parent,kind));bin(false);filter('');search('');fold([]);fail('');tell('')}}
  function reveal(){
    bin(false);filter('');search('');fold([]);show('')
  }
  function relocate(d,parent){
    if(lock.current||composing.current)return
    if(parent!==null&&!paths(live,d.id).has(parent))return fail('자기 자신이나 하위 문서 아래로 이동할 수 없습니다.')
    if(d.id===doc.id&&(dirty||blocked||doc.rev!==d.rev))return fail('현재 문서를 먼저 저장하고 최신 버전을 확인하세요.')
    if(parent===d.parent){show('');return}
    run(async()=>{
      const {id,rev,title,tags}=d
      const result=await api('save',{id,baseRev:rev,title,tags,parent,metadataOnly:true,requestId:uid()})
      if(id===doc.id)set(prev=>({...prev,parent,rev:result.rev,updated:result.updated}))
      reveal()
      await refresh()
      tell('문서를 이동했습니다.')
    })
  }
  function folder(e){
    e.preventDefault()
    if(!discard())return
    const data=new FormData(e.currentTarget)
    const parent=Number(data.get('parent'))||null
    run(async()=>{
      const saved=await api('create',{title:data.get('title'),parent,tags:'폴더',content:createNew(parent).content,requestId:uid()})
      replace({...saved,parent})
      reveal()
      await refresh()
      tell('폴더 본문에 설명을 작성할 수 있습니다.')
    })
  }
  function insert(prefix,suffix='',sample='텍스트'){
    if(lock.current)return
    const el=body.current
    const a=el.selectionStart,b=el.selectionEnd
    const str=prefix+(el.value.slice(a,b)||sample)+suffix
    edit({body:el.value.slice(0,a)+str+el.value.slice(b)})
    requestAnimationFrame(()=>{el.focus();el.setSelectionRange(a+prefix.length,a+str.length-suffix.length)})
  }
  function previewMode(value){
    if(composing.current)return
    try{
      if(value&&rich)display(content())
      view(value)
      if(!value)requestAnimationFrame(()=>rich?adapter.current?.focus():body.current?.focus())
    }catch{fail('서식을 확인하세요.')}
  }
  function convert(){
    if(composing.current)return
    compare(markdown().readMarkdown(new TextEncoder().encode(doc.body)))
    show('서식 전환 비교')
  }
  async function readFile(input){
    const chosen=await importFile(input)
    if(!discard())return
    const {title,content,tags,assets}=chosen
    replace({...fresh(null),title,content,tags:tags.join(', '),assets:content.kind==='rich'?assets:undefined})
    edit()
    tell('새 문서로 저장하세요. 첨부 '+assets.length+'개는 연결되지 않았습니다.')
  }
  const images={
    insert(file){
      if(lock.current||composing.current||preview||panel)return fail('작업을 마친 뒤 이미지를 다시 삽입하세요.')
      const w=work.current,seq=w.seq,editor=adapter.current,insert=editor.beginImage()
      run(async()=>{
        const asset=await sendImage(file)
        if(work.current!==w||w.seq!==seq||composing.current||editor!==adapter.current||!insert(asset.id))
          throw Error('입력 위치가 변경되었습니다. 이미지를 다시 삽입하세요.')
        edit({assets:[...doc.assets??[],asset]})
      })
    },
    edit(meta){
      if(lock.current||composing.current)return
      describe(meta);fail('');show('이미지 설명')
    }
  }
  function updateImage(patch){
    if(composing.current||busy)return
    try{
      if(!adapter.current.editImage(picture,patch))throw Error()
      show('')
      requestAnimationFrame(()=>adapter.current?.focus())
    }catch{fail('이미지 위치와 설명 길이를 확인하세요.')}
  }
  function move(){
    if(!doc.trashed&&!confirm('문서를 휴지통으로 보내고 공유를 해제할까요?'))return
    run(async()=>{
      await api(doc.trashed?'recover':'trash',{id:doc.id,rev:doc.rev})
      replace(doc.trashed?await api('get',{id:doc.id}):createNew(null));bin(false);await refresh()
    })
  }
  const message=error?<><p role="alert">{error}</p><span role="status">{note}</span></>:<span role="status" data-reserve={draftWarning}>{busy?'처리 중…':note||(dirty?draftWarning:'')}</span>
  const outlinePanel=<Outline foldState={outlineFold} root={root} title={doc.title} adapter={adapter} field={body} preview={preview||doc.trashed}
    revision={serial+'-'+ime} composing={composing} close={()=>{if(innerWidth<=760)menu(false)}}/>
  return <>{!login&&<Login done={start} reason={loginError}/>}
  <div hidden={!login} ref={root} className={'shell '+(screen.wide?'wide':'')}
    onCompositionStart={()=>{composing.current=true;compose(true)}}
    onCompositionEnd={()=>{composing.current=false;compose(false);bump(n=>n+1)}}>
    {nav&&!screen.wide&&<aside style={{'--pane-width':paneWidth+'px'}}>
      <header>{brand}<button aria-label="문서함 접기" onClick={()=>menu(false)}>«</button></header>
      <nav><button aria-pressed={!outline} onClick={()=>toggle(false)}>문서함</button><button aria-pressed={outline} onClick={()=>toggle(true)}>개요</button></nav>
      {outline?outlinePanel:<><nav><button className="primary" disabled={busy||ime} onClick={()=>newDoc(null)}>＋ 새 문서</button>
      <button disabled={busy||ime} onClick={()=>{choose(null);fail('');show('새 폴더')}}>새 폴더</button></nav>
      <button disabled={busy||ime} onClick={()=>newDoc(null,'markdown')}>새 Markdown 문서</button>
      <input aria-label="검색" type="search" placeholder="제목, 본문, 태그 검색" maxLength={200} value={q} onChange={e=>search(e.target.value)}/>
      <nav><button aria-pressed={!trash} onClick={()=>{bin(false);filter('');search('')}}>내 문서 {live.length}</button>
      <button aria-pressed={trash} onClick={()=>{bin(true);filter('');search('')}}>휴지통 {list.length-live.length}</button></nav>
      <Documents {...{list,live,q,matches,tag,trash,folded,fold,filter,navigate}} selected={doc.id}/>
      </>}
      <footer><a href="/licenses" target="_blank" rel="noreferrer">오픈소스 고지</a><button onClick={()=>{if(discard())run(async()=>{await api('logout');mark(false);auth(false);set(fresh(null));rows([]);url('');setTimeout(()=>location.reload(),50)})}}>로그아웃</button></footer>
    </aside>}
    {nav&&!screen.wide&&<Divider width={paneWidth} resize={resizePane}/>}
    <main>
      <header className="bar">{!nav&&!screen.wide&&<button aria-label="문서함 열기" onClick={()=>menu(true)}>☰</button>}
        <small>{doc.trashed?'휴지통':dirty?'저장 전':doc.id?'v'+doc.rev+' · '+date(doc.updated):'새 문서'}</small>
        <div className="actions">
          {!doc.trashed&&!blocked&&<>
            {!screen.wide&&<button onClick={openAI}>✦ AI</button>}
            <button disabled={!doc.id||dirty} title="저장 후 버전 기록 보기" onClick={()=>run(async()=>{versions(await api('history',{id:doc.id}));inspect(null);show('버전 기록')})}>기록</button>
            <button disabled={!doc.id} onClick={()=>show('링크 공유')}>{shared?'공유 중':'공유'}</button>
            <button className="primary" disabled={!dirty||busy||ime} title="Ctrl+S" onClick={save}>저장</button>
          </>}
          <button aria-label="더보기" onClick={()=>show('문서 관리')}>•••</button>
        </div>
      </header>
      {!panel&&<div className="message">{rich&&!error&&<span className="kind" role="alert">서식 문서</span>}{message}</div>}
      <div className={preview||doc.trashed?'paper':'paper writing'}>
        {blocked?<p>지원되지 않는 서식 문서입니다. 더보기에서 원본을 내려받으세요.</p>:doc.trashed?<><button className="primary" onClick={move}>최상위로 복구</button><Page owner doc={doc}/></>:<>
        <div className="metadata">
          <select aria-label="상위 문서" disabled={busy} value={doc.parent??''} onChange={e=>edit({parent:Number(e.target.value)||null})}>
            <option value="">최상위</option>{parents}
          </select>
          <input aria-label="태그" disabled={busy} value={doc.tags} placeholder="태그 추가 (쉼표로 구분)" maxLength={500} onChange={e=>edit({tags:e.target.value})}/>
        </div>
        {!preview&&<input className="title" aria-label="제목" placeholder="문서 제목" disabled={busy} maxLength={180} value={doc.title} onChange={e=>edit({title:e.target.value})}/>}
        <div className="tools">
          <button aria-pressed={!preview} onClick={()=>previewMode(false)}>작성</button>
          <button aria-pressed={preview} onClick={()=>previewMode(true)}>미리보기</button>
          <button aria-pressed={outline&&(nav||screen.wide)} onClick={()=>{
            if(!nav&&!screen.wide){menu(true);toggle(true)}else toggle(!outline)
          }}>문서 개요</button>{screen.controls}
          {!rich&&<button disabled={ime||busy} onClick={convert}>서식 전환</button>}
          {!rich&&!preview&&!busy&&<>
            <button title="제목" onClick={()=>insert('\n## ')}>H2</button>
            <button title="굵게" onClick={()=>insert('**','**')}><b>B</b></button>
            <button title="목록" onClick={()=>insert('\n- ')}>목록</button>
            <button title="인용" onClick={()=>insert('\n> ')}>인용</button>
            <button title="표" onClick={()=>insert('\n| 항목 | 내용 |\n| --- | --- |\n| ',' | 값 |\n','이름')}>표</button>
          </>}
        </div>
        {screen.wide&&outline&&outlinePanel}
        {rich?<Surface images={images} key={work.current.session} content={doc.content} adapter={adapter} hidden={preview}
          onChange={()=>edit()} onFailure={()=>block(true)} onError={fail}/>:<MarkdownField key={work.current.session} field={body} proposalField={proposalField} text={doc.body} hidden={preview} busy={busy} onEdit={edit}/>}
        {preview&&<Page owner doc={rich?{...doc,content:snapshot}:doc}/>}
        <footer><small>{rich?'서식 · 글꼴 미설치 시 대체 표시':'Markdown · '+characterCount(doc.body.length,navigator.language)+'자'}</small><small>Ctrl + S 저장</small></footer>
        </>}
      </div>
    </main>
    {panel&&<Modal title={panel} close={closePanel}>
      {panel==='이미지 설명'&&<form onSubmit={e=>{
        e.preventDefault()
        updateImage(Object.fromEntries(new FormData(e.currentTarget)))
      }}>
        <label>캡션<input autoFocus name="caption" defaultValue={picture.caption} maxLength={4096}/></label>
        <label>대체 텍스트<input name="alt" defaultValue={picture.alt} maxLength={2048}/></label>
        <button className="primary" disabled={busy||ime}>적용</button>
        <button type="button" className="danger" disabled={busy||ime} onClick={()=>updateImage(null)}>이미지 삭제</button>
      </form>}
      {panel==='새 폴더'&&<form onSubmit={folder}>
        <label>폴더 이름<input name="title" required maxLength={180} autoFocus/></label>
        <label>폴더 위치<select aria-label="폴더 위치" name="parent" defaultValue={item?.id??''}><option value="">최상위</option>{destinations(live)}</select></label>
        <p>본문에 설명을 쓸 수 있습니다. 폴더 태그를 지우면 일반 문서로 표시됩니다.</p>
        <button className="primary" disabled={busy||ime}>폴더 만들기</button>
      </form>}
      {panel==='문서 위치'&&<><p>{paths(live).get(item.id)}</p>
        <form onSubmit={e=>{e.preventDefault();relocate(item,Number(new FormData(e.currentTarget).get('parent'))||null)}}>
          <label>이동 위치<select aria-label="이동 위치" name="parent" defaultValue={item.parent??''}><option value="">최상위</option>{destinations(live,item.id)}</select></label>
          <button className="primary" disabled={busy||ime}>이동</button>
        </form>
        <button disabled={busy||ime} onClick={()=>newDoc(item.id)}>하위 문서 만들기</button>
        <button disabled={busy||ime} onClick={()=>show('새 폴더')}>하위 폴더 만들기</button>
      </>}
      {panel==='문서 관리'&&<>
        {blocked?<button onClick={()=>download(doc.title,{type:'application/json',bytes:doc.content.payload??JSON.stringify(doc.content.document),extension:'.json'})}>원본 내려받기</button>:<>
          {!rich?<button onClick={()=>download(doc.title,{type:'text/markdown',bytes:doc.body,extension:'.md'})}>본문 .md 내보내기</button>:
            <button disabled={!doc.id||dirty} onClick={()=>run(()=>{review(markdown().reviewMarkdownCopy(file()));show('Markdown 사본')})}>Markdown 사본 검토</button>}
          <button disabled={!doc.id||dirty||doc.trashed} onClick={()=>run(()=>download(doc.title,markdown().exportFile(file())))}>서식 보존 .bmdoc.json 내보내기</button>
          {dirty&&<p>전용 파일은 먼저 저장하세요. 충돌 시 별도 문서로 저장할 수 있습니다.</p>}
          {dirty&&doc.id&&<button onClick={()=>run(()=>{
            const latest=change()
            replace({...latest,parent:null,convert:undefined})
            edit()
          })}>별도 문서로 열기</button>}
        </>}
        <label>전용 파일 가져오기<input type="file" accept=".bmdoc.json" onChange={e=>{
          const input=e.target.files[0];e.target.value=''
          if(input)run(()=>readFile(input))
        }}/></label>
        <button onClick={()=>run(recovery)}>초안 복구</button>
        {doc.id&&!doc.trashed&&<><button disabled={dirty||busy||ime} onClick={()=>newDoc(doc.id)}>하위 문서 만들기</button>
        <button disabled={dirty||busy||ime} onClick={()=>newDoc(doc.id,'markdown')}>하위 Markdown 문서 만들기</button>
        <button className="danger" disabled={dirty||busy} onClick={move}>휴지통으로 이동</button></>}
      </>}
      {panel==='초안 복구'&&<>
        {!drafts.length&&<p>보존된 초안이 없습니다.</p>}
        {drafts.map(row=><section key={row.session}>
          <strong>{row.change.title||'제목 없음'}</strong> · {date(row.updated)} · 기준 v{row.baseRev}
          <button onClick={()=>run(()=>recover(row,false))}>복구</button>
          <button onClick={()=>run(()=>recover(row,true))}>별도 문서로 열기</button>
          <button onClick={()=>run(async()=>{
            const {session,draftKey,seq}=row
            if(confirm('이 초안을 폐기할까요?')){await api('discard',{ticket:{session,draftKey,seq}});await recovery()}
          })}>폐기</button>
        </section>)}
      </>}
      {panel==='서식 전환 비교'&&<>
        <h3>현재 원문</h3><pre>{doc.body}</pre>
        {comparison.kind==='rich'?<>
          <h3>변환 결과</h3><Display blocks={comparison.document.blocks}/>
          <p>편집 취소 기록이 초기화됩니다. 저장하면 새 버전이 됩니다.</p>
          <button className="primary" onClick={()=>{
            if(composing.current)return
            edit({content:{kind:'rich',document:comparison.document},convert:doc.id?true:undefined});show('');view(false)
          }}>서식 편집 시작</button>
        </>:<><p>안전하게 변환할 수 없습니다. 원문을 유지하세요.</p>
          {comparison.warnings.map((w,i)=><p key={i}>{w.line}행 {w.column}열 · {w.code}</p>)}</>}
        <button onClick={()=>show('')}>취소</button>
      </>}
      {panel==='Markdown 사본'&&<>
        <p>읽기 전용 사본입니다. 변경되거나 빠질 수 있는 항목을 확인하세요.</p>
        {copy.losses.some(loss=>loss.code==='RICH_V2')&&<p>위·아래 첨자와 미주는 Markdown으로 보존할 수 없습니다. 원본 .bmdoc.json을 내려받으세요.</p>}
        {copy.losses.map((loss,i)=><p key={i}>{loss.code} · {loss.path}</p>)}
        {copy.available?<button onClick={()=>{download(doc.title,copy.exportCopy({confirm:true}));show('')}}>손실 확인 후 .md 다운로드</button>:<p>변환할 수 없습니다. 전용 파일을 사용하세요.</p>}
      </>}
      {panel==='버전 기록'&&<>
        {history.map(v=><button key={v.rev} aria-pressed={v.rev===old?.rev} onClick={()=>run(async()=>inspect(await api('version',{id:doc.id,version:v.rev})))}>v{v.rev} · {date(v.updated)} · {v.title}</button>)}
        {old&&<><Page owner doc={old}/><p>{old.tags}</p><button className="primary" disabled={busy||old.rev===doc.rev} onClick={()=>run(async()=>{
          replace({...await api('restore',{id:doc.id,rev:doc.rev,version:old.rev,requestId:uid()}),parent:doc.parent});await refresh()
        })}>현재 위치에 새 버전으로 복원</button></>}
      </>}
      {panel==='링크 공유'&&<>
        <p>링크를 가진 사람은 7일 동안 저장된 제목과 본문을 읽을 수 있습니다. 새 링크를 발급하면 이전 링크는 만료됩니다.</p>
        {shared&&<p>공유 버전 v{current.shared} · {date(current.expires)} 만료</p>}
        {dirty&&<p>변경 내용을 먼저 저장하세요.</p>}
        <button className="primary" disabled={busy||dirty} onClick={()=>run(async()=>{
          const result=await api('share',{id:doc.id,rev:doc.rev})
          url(location.origin+'/#read='+result.key);await refresh()
        })}>{shared?'링크 재발급':'링크 발급'}</button>
        {link&&<><input readOnly aria-label="공유 주소" value={link} onFocus={e=>e.target.select()}/><button onClick={()=>run(async()=>{await navigator.clipboard.writeText(link);tell('복사 완료')})}>링크 복사</button></>}
        {(shared||link)&&<button className="danger" onClick={()=>run(async()=>{await api('revoke',{id:doc.id});url('');await refresh();tell('공유 해제 완료')})}>공유 해제</button>}
      </>}
      {panel==='AI 도우미'&&<Assistant capture={capture.current} applyProposal={applyProposal} Page={Page} {...{ai,doc,list,busy,pending,run,rich,dirty}}
        append={answer=>{
          if(rich){
            if(!adapter.current.command('append',answer))return fail('제안을 추가할 수 없습니다. 본문 크기와 서식을 확인하세요.')
          }
          else edit({body:doc.body+'\n\n'+answer})
          show('');view(false)
        }}/>}
      {message}
    </Modal>}
  </div></>
}
window.addEventListener('hashchange',()=>location.reload())
createRoot(document.getElementById('root')).render(key?<Shared token={key[1]}/>:<Desk/>)
