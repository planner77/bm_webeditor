import {documentPath,siteSchema} from './context.mjs'
import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import Markdown from 'react-markdown'
import gfm from 'remark-gfm'
import {version} from './package.json'

async function api(op,data={}){
  const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,op})})
  const value=await r.json()
  if(!r.ok)throw Object.assign(Error(value.error),{status:r.status})
  return value
}
const date=t=>new Date(t).toLocaleString('ko-KR',{dateStyle:'short',timeStyle:'short'})
const tags=s=>s.split(',').map(v=>v.trim()).filter(Boolean)
const brand=<strong className="brand"><b>BM</b> Solo <small>v{version}</small></strong>
function Page({doc}){
  return <article><h1>{doc.title}</h1><Markdown skipHtml remarkPlugins={[gfm]} components={{
    img:({alt})=><span>{alt}</span>,
    a:({href,children})=>/^https?:\/\//i.test(href)?<a href={href} target="_blank" rel="noreferrer">{children}</a>:<span>{children}</span>
  }}>{doc.body}</Markdown></article>
}
function Shared({token}){
  const [doc,set]=useState(null), [msg,notice]=useState('문서를 불러오는 중…')
  useEffect(()=>{api('read',{key:token}).then(set).catch(e=>notice(e.message))},[token])
  return <main className="public">{brand}<hr/>{doc?<><small>공유 문서 · 읽기 전용 · v{doc.rev} · {date(doc.updated)}</small><Page doc={doc}/></>:<p>{msg}</p>}</main>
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
function Desk(){
  const [loginError,setLoginError]=useState('')
  const [login,auth]=useState(false),[model,setModel]=useState(null),[list,rows]=useState([]),[doc,set]=useState(fresh(null))
  const [dirty,mark]=useState(false),[busy,wait]=useState(false),[error,fail]=useState(''),[note,tell]=useState('')
  const [q,search]=useState(''),[matches,found]=useState(null),[tag,filter]=useState(''),[trash,bin]=useState(false)
  const [preview,view]=useState(false),[panel,show]=useState(''),[history,versions]=useState([]),[old,inspect]=useState(null)
  const [link,url]=useState(''),[prompt,ask]=useState('핵심 내용을 요약하고 후속 조치를 정리해 주세요.'),[answer,suggest]=useState('')
  const [usePath,withPath]=useState(false),[schema,withSchema]=useState(false)
  const context=panel==='AI 도우미'?documentPath(doc,list):null
  const [nav,menu]=useState(window.innerWidth>760),[folded,fold]=useState([])
  const body=useRef(),lock=useRef(false)
  async function run(job){
    if(lock.current)return
    lock.current=true; wait(true);fail('');tell('')
    try{await job()}catch(e){
      if(e.status===401){show('');auth(false);setLoginError(dirty?'다시 로그인하면 현재 초안으로 돌아갑니다.':'')}
      else if(!login)setLoginError(e.message)
      fail(e.message)
    }finally{lock.current=false;wait(false)}
  }
  async function requestSuggestion(){
    const request={prompt,body:doc.body,includeSchema:schema,documentContext:usePath?context:undefined}
    suggest('')
    withPath(false)
    withSchema(false)
    suggest((await api('assist',request)).answer)
  }
  function replace(d){
    set(d);mark(false);show('');view(false);url('');suggest('');inspect(null)
    if(window.innerWidth<=760)menu(false)
  }
  function edit(patch){set(d=>({...d,...patch}));mark(true);tell('');fail('')}
  async function refresh(){
    const all=await api('list')
    rows(all)
    return all
  }
  function start(){
    run(async()=>{
      const info=await api('status')
      setModel(info.model)
      const all=await refresh()
      auth(true)
      if(!dirty){
        const first=all.find(d=>!d.trashed)
        replace(first?await api('get',{id:first.id}):fresh(null))
      }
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
    if(!dirty||busy||doc.trashed)return
    run(async()=>{
      const d=await api(doc.id?'save':'create',doc)
      set(d);mark(false);tell('저장 완료');await refresh()
    })
  }
  useEffect(()=>{
    function key(e){
      if(!e.isComposing&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){
        e.preventDefault()
        if(login&&!panel)save()
      }
    }
    function warn(e){if(dirty){e.preventDefault();e.returnValue=true}}
    window.addEventListener('keydown',key);window.addEventListener('beforeunload',warn)
    return ()=>{window.removeEventListener('keydown',key);window.removeEventListener('beforeunload',warn)}
  })
  if(!login)return <Login done={start} reason={loginError}/>
  const current=list.find(x=>x.id===doc.id)
  const live=list.filter(x=>!x.trashed)
  const shared=current?.expires>Date.now()
  const discard=()=>!dirty||confirm('저장하지 않은 변경을 버릴까요?')
  function open(id){
    if(discard())run(async()=>replace(await api('get',{id})))
  }
  function newDoc(parent){if(!lock.current&&discard()){replace(fresh(parent));bin(false);filter('');search('');fold([]);fail('');tell('')}}
  const byParent=new Map()
  for(const item of live){
    if(!byParent.has(item.parent))byParent.set(item.parent,[])
    byParent.get(item.parent).push(item)
  }
  function tree(items){
    return <ul>{items.map(d=>{
      const children=q||tag||trash?[]:(byParent.get(d.id)||[])
      const hidden=folded.includes(d.id)
      return <li key={d.id}><div className={doc.id===d.id?'active':''}>
        {children.length?<button aria-label={d.title+' 하위 문서'} aria-expanded={!hidden} onClick={()=>fold(hidden?folded.filter(x=>x!==d.id):folded.concat(d.id))}>{hidden?'›':'⌄'}</button>:<span>▤</span>}
        <button title={d.title} onClick={()=>open(d.id)}>{d.title}</button>
      </div>{!hidden&&children.length>0&&tree(children)}</li>
    })}</ul>
  }
  const visible=list.filter(d=>!!d.trashed===trash&&(!matches||matches.includes(d.id))&&(!tag||tags(d.tags).includes(tag))&&(trash||q||tag||d.parent===null))
  function insert(prefix,suffix='',sample='텍스트'){
    if(lock.current)return
    const el=body.current
    const a=el.selectionStart,b=el.selectionEnd
    const str=prefix+(el.value.slice(a,b)||sample)+suffix
    edit({body:el.value.slice(0,a)+str+el.value.slice(b)})
    requestAnimationFrame(()=>{el.focus();el.setSelectionRange(a+prefix.length,a+str.length-suffix.length)})
  }
  function download(){
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([doc.body],{type:'text/markdown'}))
    a.download=(doc.title||'초안')+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  function move(){
    if(!doc.trashed&&!confirm('문서를 휴지통으로 보내고 공유를 해제할까요?'))return
    run(async()=>{
      await api(doc.trashed?'recover':'trash',doc)
      replace(doc.trashed?await api('get',doc):fresh(null));bin(false);await refresh()
    })
  }
  const message=error?<p role="alert">{error}</p>:<span role="status">{busy?'처리 중…':note}</span>
  return <div className="shell">
    {nav&&<aside>
      <header>{brand}<button aria-label="문서함 접기" onClick={()=>menu(false)}>«</button></header>
      <button className="primary" onClick={()=>newDoc(null)}>＋ 새 문서</button>
      <input aria-label="검색" type="search" placeholder="제목, 본문, 태그 검색" maxLength={200} value={q} onChange={e=>search(e.target.value)}/>
      <nav><button aria-pressed={!trash} onClick={()=>{bin(false);filter('');search('')}}>내 문서 {live.length}</button>
      <button aria-pressed={trash} onClick={()=>{bin(true);filter('');search('')}}>휴지통 {list.length-live.length}</button></nav>
      <section className="tree">{visible.length?tree(visible):<p>표시할 문서가 없습니다.</p>}</section>
      {!trash&&<section className="tags"><small>태그</small><div>{[...new Set(live.flatMap(d=>tags(d.tags)))].map(t=><button key={t} aria-pressed={tag===t} onClick={()=>filter(tag===t?'':t)}># {t}</button>)}</div></section>}
      <footer><a href="/licenses" target="_blank" rel="noreferrer">오픈소스 고지</a><button onClick={()=>{if(discard())run(async()=>{await api('logout');mark(false);auth(false);set(fresh(null));rows([]);url('');suggest('');setTimeout(()=>location.reload(),50)})}}>로그아웃</button></footer>
    </aside>}
    <main>
      <header className="bar">{!nav&&<button aria-label="문서함 열기" onClick={()=>menu(true)}>☰</button>}
        <small>{doc.trashed?'휴지통':dirty?'저장 전':doc.id?'v'+doc.rev+' · '+date(doc.updated):'새 문서'}</small>
        <div className="actions">
          {!doc.trashed&&<>
            <button onClick={()=>{withPath(false);withSchema(false);suggest('');show('AI 도우미')}}>✦ AI</button>
            <button disabled={!doc.id||dirty} title="저장 후 버전 기록 보기" onClick={()=>run(async()=>{versions(await api('history',{id:doc.id}));inspect(null);show('버전 기록')})}>기록</button>
            <button disabled={!doc.id} onClick={()=>show('링크 공유')}>{shared?'공유 중':'공유'}</button>
            <button className="primary" disabled={!dirty||busy} title="Ctrl+S" onClick={save}>저장</button>
          </>}
          <button aria-label="더보기" onClick={()=>show('문서 관리')}>•••</button>
        </div>
      </header>
      {!panel&&<div className="message">{message}</div>}
      <div className="paper">
        {doc.trashed?<><button className="primary" onClick={move}>최상위로 복구</button><Page doc={doc}/></>:<>
        <div className="metadata">
          <select aria-label="상위 문서" disabled={busy} value={doc.parent??''} onChange={e=>edit({parent:Number(e.target.value)||null})}>
            <option value="">최상위</option>{live.filter(d=>d.id!==doc.id).map(d=><option key={d.id} value={d.id}>{d.title}</option>)}
          </select>
          <input aria-label="태그" disabled={busy} value={doc.tags} placeholder="태그 추가 (쉼표로 구분)" maxLength={500} onChange={e=>edit({tags:e.target.value})}/>
        </div>
        {!preview&&<input className="title" aria-label="제목" placeholder="문서 제목" disabled={busy} maxLength={180} value={doc.title} onChange={e=>edit({title:e.target.value})}/>}
        <div className="tools">
          <button aria-pressed={!preview} onClick={()=>view(false)}>작성</button>
          <button aria-pressed={preview} onClick={()=>view(true)}>미리보기</button>
          {!preview&&!busy&&<>
            <button title="제목" onClick={()=>insert('\n## ')}>H2</button>
            <button title="굵게" onClick={()=>insert('**','**')}><b>B</b></button>
            <button title="목록" onClick={()=>insert('\n- ')}>목록</button>
            <button title="인용" onClick={()=>insert('\n> ')}>인용</button>
            <button title="표" onClick={()=>insert('\n| 항목 | 내용 |\n| --- | --- |\n| ',' | 값 |\n','이름')}>표</button>
          </>}
        </div>
        <textarea ref={body} hidden={preview} disabled={busy} aria-label="본문" value={doc.body} maxLength={500000} placeholder="Markdown으로 작성하세요. 제목, 목록, 표를 넣고 미리보기에서 확인할 수 있습니다." onChange={e=>edit({body:e.target.value})}/>
        {preview&&<Page doc={doc}/>}
        <footer><small>Markdown · {doc.body.length.toLocaleString()}자</small><small>Ctrl + S 저장</small></footer>
        </>}
      </div>
    </main>
    {panel&&<Modal title={panel} close={()=>{if(!busy){show('');fail('');tell('')}}}>
      {panel==='문서 관리'&&<>
        <button onClick={download}>본문 .md 내보내기</button>
        {doc.id&&!doc.trashed&&<><button disabled={dirty} onClick={()=>newDoc(doc.id)}>하위 문서 만들기</button>
        <button className="danger" disabled={dirty||busy} onClick={move}>휴지통으로 이동</button></>}
      </>}
      {panel==='버전 기록'&&<>
        {history.map(v=><button key={v.rev} aria-pressed={v.rev===old?.rev} onClick={()=>run(async()=>inspect(await api('version',{id:doc.id,version:v.rev})))}>v{v.rev} · {date(v.updated)} · {v.title}</button>)}
        {old&&<><Page doc={old}/><p>{old.tags}</p><button className="primary" disabled={busy||old.rev===doc.rev} onClick={()=>run(async()=>{
          replace(await api('restore',{id:doc.id,rev:doc.rev,version:old.rev}));await refresh()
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
      {panel==='AI 도우미'&&<>
        <p>{model?'현재 본문 전체와 요청을 '+model+' 모델로 보냅니다.':'서버 .env에 LLM_URL과 LLM_MODEL을 설정하고 재시작하세요.'}</p>
        <fieldset disabled={busy||!model}>
          <legend>이번 요청에 추가할 문맥</legend>
          <label><input type="checkbox" checked={usePath} disabled={!context} onChange={e=>withPath(e.target.checked)}/>문서 경로·제목·태그</label>
          {!context&&<small>문서 위치를 확인하세요. 상위 경로는 16단계까지 지원합니다.</small>}
          {usePath&&context&&<p className="context">{JSON.stringify(context,null,2)}</p>}
          <label><input type="checkbox" checked={schema} onChange={e=>withSchema(e.target.checked)}/>사이트 구조·문서 스키마 설명</label>
          {schema&&<p className="context">{Object.values(siteSchema).join('\n')}</p>}
        </fieldset>
        <textarea disabled={busy} aria-label="AI 요청" value={prompt} maxLength={2000} onChange={e=>ask(e.target.value)}/>
        <button disabled={!model||busy||!prompt.trim()||(usePath&&!context)} className="primary" onClick={()=>run(requestSuggestion)}>제안 요청</button>
        {answer&&<><Page doc={{title:'제안',body:answer}}/><button disabled={busy||doc.body.length+answer.length+2>500000} onClick={()=>{edit({body:doc.body+'\n\n'+answer});show('');view(false);suggest('')}}>본문 끝에 추가</button></>}
      </>}
      {message}
    </Modal>}
  </div>
}
window.addEventListener('hashchange',()=>location.reload())
const key=location.hash.match(/^#read=(.*)$/)
createRoot(document.getElementById('root')).render(key?<Shared token={key[1]}/>:<Desk/>)
