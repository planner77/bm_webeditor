import React,{useState} from 'react'
import {estimate,messagesFor} from '../budget.mjs'
import {definitions} from '../tool-schema.mjs'
import {api} from './start.mjs'
import {documentPath,material,schemaLabels} from '../context.mjs'

export function Assistant({capture,Page,ai,doc,list,busy,pending,run,rich,dirty,append}){
  const {range,full}=capture
  const initial=!range?'document':ai.contextOptions?.selectionFirst?'selection':''
  const [mode,setMode]=useState(initial)
  const [near,offer]=useState(null),[excerpts,include]=useState([])
  const [confirming,review]=useState(false)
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
  function reset(next=initial){
    setMode(next)
    include([]);offer(null);review(false)
    withPath(false)
    withSchema([])
    clearAccess()
    report(null)
    suggest('')
  }
  if(!model)return <p role="status">AI 연결이 꺼져 있습니다. 관리자에게 모델 설정을 확인해 주세요. 문서는 계속 편집할 수 있습니다.</p>
  const text=mode==='selection'?range.text:mode?full:''
  const input={aiVersion:1,profileId:id,prompt,body:text,context:{
    kind:rich?'rich':'markdown',source:dirty||!doc.id?'draft':'saved',mode:mode||'document',
    excerpts:excerpts.length?excerpts:undefined,
    metadata:usePath?context:undefined,schemaParts:parts.length?parts:undefined
  }}
  if(doc.id)input.base={id:doc.id,rev:doc.rev}
  if(retrieve)input.retrieval={documents:selected.map(({id,rev})=>({id,rev})),search:!!selected.length&&search}
  const preview=material(input,ai.contextOptions)
  if(retrieve)preview.documents=selected.map(({title,rev})=>({title,rev}))
  const {limit,output}=ai.contextOptions.budgets[id]
  const tools=retrieve?definitions(parts,input.retrieval,ai.contextOptions.limit):undefined
  const projected=retrieve?{...preview,documents:preview.documents.map(d=>({docRef:'_'.repeat(22),...d}))}:preview
  const cost=estimate(messagesFor(projected),tools)
  const chars=text.length+excerpts.reduce((n,e)=>n+e.text.length,0)
  const over=chars>60000||(limit!==null&&cost>limit)
  const extra=parts.length+Number(usePath)+excerpts.length+Number(retrieve)
  const canSend=mode&&!over&&prompt.trim()&&(!usePath||context)&&(!retrieve||selected.length||parts.length)
  async function request(){
    reset()
    if(!capture.valid())throw Error('편집본이 바뀌었습니다. 다시 선택하세요.')
    const controller=new AbortController()
    pending.current=controller
    try{
      const result=await api('assist',input,controller.signal)
      if(capture.valid()&&!controller.signal.aborted){report(result);suggest(result.answer)}
    }catch(e){
      if(!controller.signal.aborted)throw e
    }finally{pending.current=null}
  }
  return <>
    <div className="ai-model">
      {ai.profiles.length>1?<label>사용 모델<select value={id} disabled={busy}
        onChange={e=>{select(e.target.value);reset()}}>
        {ai.profiles.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}
      </select></label>:<strong>사용 모델 · {model.label}</strong>}
      <small>저장본 조회 {model.supportsTools?'지원':'미지원'} · 스트리밍 {model.supportsStream?'지원':'미지원'}</small>
    </div>
    <fieldset disabled={busy}>
      <legend>전송 범위 · {input.context.source==='draft'?'편집본':'저장본'} · {rich?'서식 평문':'Markdown 원문'}</legend>
      <div className="ai-range">{[['selection','선택 영역'],['document','전체 문서']].map(([value,label])=>
        <label key={value}><input type="radio" name="scope" checked={mode===value} disabled={!range&&value==='selection'}
          onChange={()=>{reset(value)}}/>{label}</label>)}</div>
      {!mode?<small>전송할 범위를 선택하세요.</small>:<small>본문 {text.length.toLocaleString()}자
        {mode==='selection'&&<> · 선택 밖 {Math.max(0,full.length-text.length).toLocaleString()}자 제외{!text.trim()&&' · 공백만 선택됨'}</>}</small>}
      {mode==='selection'&&<details onToggle={e=>{if(e.currentTarget.open&&!near)offer(capture.surrounding())}}>
        <summary>개요·주변 문단 추가 ({excerpts.length}/8)</summary>
        <div className="ai-docs">{near?.map((item,i)=><label key={i}>
          <input type="checkbox" checked={excerpts.includes(item)} disabled={!excerpts.includes(item)&&excerpts.length>=8}
            onChange={e=>include(e.target.checked?[...excerpts,item]:excerpts.filter(x=>x!==item))}/>
          <span>{item.kind==='heading'?'제목':'문단'} · {item.text}</span>
        </label>)}{near?.length===0&&<small>추가할 제목이나 문단이 없습니다.</small>}</div>
      </details>}
    </fieldset>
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
        <div className="ai-docs">{list.filter(d=>!d.trashed).map((d,i)=><label key={d.id}>
          <input type="checkbox" checked={selected.includes(d)} disabled={!selected.includes(d)&&selected.length>=10}
            onChange={e=>{
              choose(e.target.checked?[...selected,d]:selected.filter(item=>item!==d))
              enableSearch(false)
            }}/>목록 {i+1} · {d.title} · v{d.rev} · {new Date(d.updated).toLocaleString('ko-KR')}
        </label>)}</div>
        {ai.contextOptions.search&&<label><input type="checkbox" checked={search} disabled={!selected.length}
          onChange={e=>enableSearch(e.target.checked)}/>제목·본문·태그 검색 허용</label>}
      </>}
    </fieldset>}
    <details><summary>전송 내용 미리보기</summary>
      <div className="context">{JSON.stringify(preview,null,2)}</div>
    </details>
    <textarea disabled={busy} aria-label="AI 요청" value={prompt} maxLength={2000} onChange={e=>ask(e.target.value)}/>
    <div className={'ai-cost'+(over?' over':'')} aria-live="polite">
      {limit===null?'모델 한도 미확인':'추정 입력 '+cost.toLocaleString()+' / '+limit.toLocaleString()+' 토큰'}
      {output&&' · 출력 예약 '+output.toLocaleString()}
      {over&&<><p>{chars>60000?(chars-60000).toLocaleString()+'자':(cost-limit).toLocaleString()+' 토큰'} 초과 · 추가 자료를 빼거나 본문 일부를 선택하세요. 자동으로 자르지 않습니다.</p>
        {extra>0&&<button disabled={busy} onClick={()=>{reset();review(true)}}>추가 자료 {extra}개 제외하고 다시 확인</button>}</>}
      {confirming&&!over&&<p>추가 자료를 제외했습니다. 미리보기를 확인하고 제안 요청을 누르세요.</p>}
    </div>
    {busy?<button onClick={()=>{pending.current?.abort();reset()}}>요청 취소</button>:
      <button disabled={!canSend} className="primary" onClick={()=>run(request)}>제안 요청</button>}
    {result?.usage&&<small className="ai-usage">누적 추정 입력 {result.usage.reduce((n,u)=>n+u.estimated,0).toLocaleString()} 토큰 ·
      {result.usage.every(u=>Number.isInteger(u.input)&&Number.isInteger(u.output))?
        ' 모델 보고 입력 '+result.usage.reduce((n,u)=>n+u.input,0)+' / 출력 '+result.usage.reduce((n,u)=>n+u.output,0):' 모델 사용량 미확인'}</small>}
    {!!result?.sources?.length&&<p>조회한 저장본 · {result.sources.map(d=>d.title+' v'+d.rev).join(', ')}</p>}
    {result?.truncated&&<p role="status">한도를 넘어 일부 조회 항목을 제외했습니다.</p>}
    {answer&&<><Page doc={{title:"제안",body:answer}}/>
      <button disabled={busy||(!rich&&full.length+answer.length+2>500000)} onClick={()=>{if(capture.valid())append(answer)}}>본문 끝에 추가</button></>}
  </>
}
