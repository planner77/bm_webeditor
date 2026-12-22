import React,{useState,useLayoutEffect,useRef,useImperativeHandle} from 'react'
import {createPortal} from 'react-dom'
import {Surface,useScreen,Outline} from '../editor/surface.jsx'
import {uid} from '../editor/table.mjs'
import {validateDocument} from '../document/model/index.mjs'
import {plain} from '../document/views/index.mjs'
import css from '../style.css'

export function BMEditor(props){
  const el=useRef()
  const [shadow,attach]=useState(null)
  useLayoutEffect(()=>{attach(el.current.shadowRoot||el.current.attachShadow({mode:'open'}))},[])
  return <div ref={el}>{shadow&&createPortal(<><style>{css.replace(':root',':host')}</style><Session {...props}/></>,shadow)}</div>
}

function Session({host,documentKey,readOnly=false,onEvent,ref}){
  const root=useRef(),adapter=useRef(),field=useRef(),composing=useRef(false)
  const serviceButton=useRef(),restoreFocus=useRef(false),operation=useRef()
  const state=useRef({generation:0}),events=useRef(onEvent)
  events.current=onEvent
  const [current,set]=useState(null),[seq,update]=useState(0),[outline,toggle]=useState(false)
  const [notice,notify]=useState(''),[busy,wait]=useState(false),[done,finish]=useState(false)
  const [capability,allowAssist]=useState(null),[assisting,requesting]=useState(false)
  const screen=useScreen(root,host?.fullscreen===true,composing,notify)
  const switched=!!current&&host!==state.current.host
  const locked=!!(readOnly||current?.readOnly||switched)
  const send=(type,detail={})=>events.current?.('bm-'+type,detail)
  const error=code=>{send('error',{code});notify('요청을 처리할 수 없습니다. '+code);return false}
  const active=w=>state.current===w&&!w.dead
  function destroy(){
    const w=state.current
    w.dead=true
    w.controller?.abort()
    operation.current?.abort()
    adapter.current?.destroy()
  }
  async function load(key){
    const prev=state.current
    if(prev.dead)return false
    if(prev.dirty||prev.pending||composing.current)return error('DIRTY')
    prev.controller?.abort()
    operation.current?.abort()
    operation.current=null
    requesting(false)
    const w=state.current={generation:prev.generation+1,controller:new AbortController(),seq:0,key,host}
    set(null);toggle(false);notify('');update(0)
    try{
      const doc=structuredClone(await host.load(key,w.controller.signal))
      if(!active(w))return false
      if(doc.key!==key||typeof doc.readOnly!=='boolean'||!Number.isSafeInteger(doc.rev)||doc.rev<0)throw Error()
      if(doc.content.kind==='rich'){
        validateDocument(doc.content.document)
        if(doc.content.document.schemaVersion===2&&!host.documentVersions?.includes(2))return error('DOCUMENT_VERSION')
      }
      else if(doc.content.kind!=='markdown'||typeof doc.content.source!=='string'||doc.content.source.length>500000)throw Error()
      w.doc=doc
      set(doc)
      return true
    }catch{return active(w)&&error('LOAD')}
  }
  function getSnapshot(){
    const w=state.current
    if(switched||!active(w)||!w.doc||w.doc!==current)return null
    return current.content.kind==='rich'?adapter.current.snapshot():{kind:'markdown',source:w.doc.content.source}
  }
  function change(){
    const w=state.current
    if(!active(w)||locked||w.doc!==current)return
    w.dirty=true
    w.requestId=uid()
    update(++w.seq)
    send('change',{seq:w.seq,dirty:true})
  }
  async function requestSave(){
    const w=state.current
    if(!active(w)||locked||!w.dirty||!host.save||w.pending||composing.current)return false
    const seq=w.seq
    w.pending=true;wait(true)
    try{
      const content=getSnapshot()
      if(content.document?.schemaVersion===2&&!host.documentVersions?.includes(2))return error('DOCUMENT_VERSION')
      const {rev}=await host.save({key:w.key,baseRev:w.doc.rev,content,requestId:w.requestId},w.controller.signal)
      if(!active(w))return false
      if(!Number.isSafeInteger(rev)||rev<=w.doc.rev)throw Error()
      adapter.current?.saved(content.document?.schemaVersion)
      w.doc.rev=rev
      w.dirty=w.seq!==seq
      send('saved',{rev})
      return true
    }catch(e){
      if(!active(w))return false
      if(e?.status===409){send('conflict');return false}
      return error('SAVE')
    }finally{if(active(w)){wait(false);w.pending=false}}
  }
  async function assist(){
    const w=state.current
    if(locked||!active(w)||operation.current||!canAssist)return
    const controller=new AbortController()
    operation.current=controller
    const signal=AbortSignal.any([controller.signal,w.controller.signal])
    const pending=()=>active(w)&&operation.current===controller&&!signal.aborted
    requesting(true)
    notify('')
    try{
      const snapshot=getSnapshot()
      const body=snapshot.kind==='rich'?plain(snapshot.document.blocks):snapshot.source
      if(body.length>60000)throw Error()
      const result=host.services===undefined
        ?await host.assist({body},signal)
        :await host.services.assist({key:w.key,rev:w.doc.rev,body},signal)
      if(host.services!==undefined&&(typeof result!=='string'||result.length>500000))throw Error()
      if(pending())notify(String(result))
    }catch{if(pending())error('SERVICE')}
    finally{if(pending()){operation.current=null;requesting(false)}}
  }
  function cancelAssist(){
    if(!operation.current)return
    operation.current.abort()
    operation.current=null
    restoreFocus.current=true
    requesting(false)
    notify('AI 요청을 취소했습니다.')
  }
  async function checkAsset(){
    const w=state.current
    if(switched||!active(w))return
    try{
      const ref=current.assets?.[0]
      if(!ref)throw Error()
      const blob=await host.resolveAsset(ref.id,w.controller.signal)
      if(!active(w))return
      if(!(blob instanceof Blob)||blob.size!==ref.byteLength||blob.type!==ref.mediaType)throw Error()
      const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))
      if(digest.toHex()!==ref.sha256)throw Error()
      if(active(w))notify('첨부 무결성 확인')
    }catch{if(active(w))error('SERVICE')}
  }
  useImperativeHandle(ref,()=>({load,getSnapshot,requestSave,focus(){adapter.current?.focus();field.current?.focus()},
    destroy(){destroy();finish(true)}}))
  useLayoutEffect(()=>{state.current.dead=false;return destroy},[])
  useLayoutEffect(()=>{load(documentKey)},[documentKey,host])
  const services=host?.services
  const canAssist=services===undefined?typeof host?.assist==='function'
    :capability?.session===state.current&&capability.services===services
  useLayoutEffect(()=>{
    if(!current||locked)return
    const w=state.current
    const controller=new AbortController()
    const signal=AbortSignal.any([controller.signal,w.controller.signal])
    if(services!==undefined)Promise.resolve().then(async()=>{
      if(signal.aborted||!active(w))return
      try{
        const result=await services.negotiate({versions:[1],capabilities:['assist']},signal)
        if(signal.aborted||!active(w))return
        if(result?.version!==1)return error('SERVICE_VERSION')
        if(Array.isArray(result.capabilities)&&result.capabilities.includes('assist')&&typeof services.assist==='function')
          allowAssist({session:w,services})
      }catch{if(active(w)&&!signal.aborted)error('SERVICE')}
    })
    return ()=>{
      controller.abort()
      operation.current?.abort()
      operation.current=null
      requesting(false)
      allowAssist(null)
    }
  },[current,host,services,locked])
  useLayoutEffect(()=>{
    if(!assisting&&restoreFocus.current){
      restoreFocus.current=false
      serviceButton.current?.focus()
    }
  },[assisting])
  useLayoutEffect(()=>{
    if(current&&state.current.doc===current)send('ready')
  },[current])
  if(done)return null
  return <div ref={root} className={screen.wide?'public wide':'embed'}
    onCompositionStart={()=>{composing.current=true}} onCompositionEnd={()=>{composing.current=false}}
    onKeyDown={e=>{if((e.metaKey||e.ctrlKey)&&e.key==='s'){e.preventDefault();if(!e.isComposing)requestSave()}}}>
    {current&&<>
      <div className="tools">
        <button disabled={locked||!host.save||busy||!state.current.dirty} onClick={requestSave}>저장</button>
        <button ref={serviceButton} disabled={locked||!canAssist||assisting} onClick={assist}>AI로 본문 보내기</button>
        {assisting&&<button type="button" onClick={cancelAssist}>AI 요청 취소</button>}
        <button disabled={switched||!current.assets?.length||!host.resolveAsset} onClick={checkAsset}>첨부 확인</button>
        <button onClick={()=>toggle(!outline)}>개요</button>{screen.controls}
      </div>
      {outline&&<Outline root={root} field={field} adapter={adapter} revision={seq} composing={composing}/>}
      {current.content.kind==='rich'?<Surface key={state.current.generation} content={current.content} adapter={adapter}
        allowV2={!!host.documentVersions?.includes(2)} readOnly={locked} onChange={change} onError={notify}/>:<textarea key={state.current.generation}
        aria-label="본문" ref={field} maxLength={500000} readOnly={locked} defaultValue={current.content.source}
        onChange={e=>{current.content.source=e.target.value;change()}}/>}
    </>}
    <p role="status">{notice}</p>
  </div>
}
