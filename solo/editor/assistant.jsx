import React,{useState} from 'react'
import {api} from './start.mjs'
import {plain} from '../document/views/index.mjs'
import {documentPath,material,schemaLabels} from '../context.mjs'

export function Assistant({Page,ai,doc,list,busy,pending,run,rich,content,dirty,append}){
  const [id,select]=useState(ai.defaultProfileId)
  const model=ai.profiles?.find(m=>m.id===id)
  const [prompt,ask]=useState('핵심 내용을 요약하고 후속 조치를 정리해 주세요.')
  const [answer,suggest]=useState('')
  const [usePath,withPath]=useState(false),[parts,withSchema]=useState([])
  const [retrieve,allow]=useState(false),[selected,choose]=useState([]),[search,enableSearch]=useState(false)
  const [result,report]=useState(null)
  function clearAccess(){
    choose([]);enableSearch(false);allow(false)
  }
  const context=documentPath(doc,list)
  function reset(){
    withPath(false)
    withSchema([])
    clearAccess()
    report(null)
    suggest('')
  }
  const [text]=useState(()=>rich?plain(content().document.blocks):doc.body)
  const input={aiVersion:1,profileId:id,prompt,body:text,context:{
    kind:rich?'rich':'markdown',source:dirty||!doc.id?'draft':'saved',mode:'document',
    metadata:usePath?context:undefined,schemaParts:parts.length?parts:undefined
  }}
  if(retrieve)input.retrieval={documents:selected.map(({id,rev})=>({id,rev})),search:!!selected.length&&search}
  const preview={...material(input,ai.contextOptions),...retrieve?{documents:selected.map(({title,rev})=>({title,rev}))}:{}}
  async function request(){
    reset()
    if(text.length>60000)throw Error('본문을 60,000자 이내로 줄여 주세요.')
    const controller=new AbortController()
    pending.current=controller
    try{
      const result=await api('assist',input,controller.signal)
      if(!controller.signal.aborted){report(result);suggest(result.answer)}
    }catch(e){
      if(!controller.signal.aborted)throw e
    }finally{pending.current=null}
  }
  if(!model)return <p role="status">AI 연결이 꺼져 있습니다. 관리자에게 모델 설정을 확인해 주세요. 문서는 계속 편집할 수 있습니다.</p>
  return <>
    <div className="ai-model">
      {ai.profiles.length>1?<label>사용 모델<select value={id} disabled={busy}
        onChange={e=>{select(e.target.value);reset()}}>
        {ai.profiles.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}
      </select></label>:<strong>사용 모델 · {model.label}</strong>}
      <small>저장본 조회 {model.supportsTools?'지원':'미지원'} · 스트리밍 {model.supportsStream?'지원':'미지원'}</small>
    </div>
    <p>{input.context.source==='draft'?'편집본':'저장본'} · {rich?'서식 문서 평문':'Markdown 원문'}을 보냅니다.</p>
    <fieldset disabled={busy}>
      <legend>이번 요청에 추가할 문맥</legend>
      <label><input type="checkbox" checked={usePath} disabled={!context||!ai.contextOptions.path} onChange={e=>withPath(e.target.checked)}/>문서 경로·제목·태그</label>
      {!context&&<small>문서 위치를 확인하세요. 상위 경로는 16단계까지 지원합니다.</small>}
      {usePath&&context&&<p className="context">{JSON.stringify(context,null,2)}</p>}
      {Object.entries(schemaLabels).map(([key,label])=><label key={key}>
        <input type="checkbox" checked={parts.includes(key)} disabled={!ai.contextOptions.schema}
          onChange={e=>withSchema(e.target.checked?[...parts,key]:parts.filter(p=>p!==key))}/>{label}
      </label>)}
    </fieldset>
    {model.supportsTools&&ai.contextOptions.tools&&<fieldset disabled={busy}>
      <legend>저장본 조회 권한</legend>
      <label><input type="checkbox" checked={retrieve} onChange={e=>e.target.checked?allow(true):clearAccess()}/>이번 요청에서 조회 허용</label>
      {retrieve&&<>
        <small>선택한 저장본의 제목·버전, 개요와 본문을 조회합니다. 위에서 고른 구조는 요청이 있을 때만 제공합니다.</small>
        <div className="ai-docs">{list.filter(d=>!d.trashed).map(d=><label key={d.id}>
          <input type="checkbox" checked={selected.includes(d)} disabled={!selected.includes(d)&&selected.length>=10}
            onChange={e=>{
              choose(e.target.checked?[...selected,d]:selected.filter(item=>item!==d))
              enableSearch(false)
            }}/>{d.title} · v{d.rev} · {new Date(d.updated).toLocaleString('ko-KR')}
        </label>)}</div>
        {ai.contextOptions.search&&<label><input type="checkbox" checked={search} disabled={!selected.length}
          onChange={e=>enableSearch(e.target.checked)}/>제목·본문·태그 검색 허용</label>}
      </>}
    </fieldset>}
    <details><summary>전송 내용 미리보기</summary>
      <div className="context">{JSON.stringify(preview,null,2)}</div>
    </details>
    <textarea disabled={busy} aria-label="AI 요청" value={prompt} maxLength={2000} onChange={e=>ask(e.target.value)}/>
    {busy?<button onClick={()=>{pending.current?.abort();reset()}}>요청 취소</button>:
      <button disabled={!prompt.trim()||(usePath&&!context)||(retrieve&&!selected.length&&!parts.length)} className="primary" onClick={()=>run(request)}>제안 요청</button>}
    {!!result?.sources?.length&&<p>조회한 저장본 · {result.sources.map(d=>d.title+' v'+d.rev).join(', ')}</p>}
    {result?.truncated&&<p role="status">한도를 넘어 일부 조회 항목을 제외했습니다.</p>}
    {answer&&<><Page doc={{title:"제안",body:answer}}/>
      <button disabled={busy||doc.body.length+answer.length+2>500000} onClick={()=>append(answer)}>본문 끝에 추가</button></>}
  </>
}
