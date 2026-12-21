import React,{useMemo,useRef,useState} from 'react'
import {estimate,messagesFor} from '../budget.mjs'
import {definitions} from '../tool-schema.mjs'
import {Evidence} from './evidence.jsx'
import {ProposalPreview} from './proposal-preview.jsx'
import {parseProposal,proposalInstruction} from './proposal.mjs'
import {api} from './start.mjs'
import {documentPath,material,schemaLabels} from '../context.mjs'

export function Assistant({capture,applyProposal,Page,ai,doc,list,busy:requesting,pending,run,rich,dirty,append}){
  const {range,full}=capture
  const initial=!range?'document':ai.contextOptions?.selectionFirst?'selection':''
  const [mode,setMode]=useState(initial)
  const [near,offer]=useState(null),[excerpts,include]=useState([])
  const [confirming,review]=useState(false)
  const [id,select]=useState(ai.defaultProfileId)
  const model=ai.profiles?.find(m=>m.id===id)
  const [prompt,ask]=useState('핵심 내용을 요약하고 후속 조치를 정리해 주세요.')
  const [answer,suggest]=useState('')
  const [structured,enableStructure]=useState(false),[proposal,setProposal]=useState(null)
  const [applying,markApplying]=useState(false),[applyError,setApplyError]=useState('')
  const trigger=useRef()
  const busy=requesting||applying
  const scope=useMemo(()=>structured&&mode?capture.scope(mode):null,[capture,structured,mode])
  const [usePath,withPath]=useState(false),[parts,withSchema]=useState([])
  const [retrieve,allow]=useState(false),[selected,choose]=useState([]),[search,enableSearch]=useState(false)
  const [related,relate]=useState(false),[images,describe]=useState(false)
  const [extended,extend]=useState(false),[past,permit]=useState({})
  const [result,report]=useState(null)
  function clearAccess(){
    choose([]);enableSearch(false);allow(false);extend(false);permit({});relate(false);describe(false)
  }
  const context=documentPath(doc,list)
  function reset(next=initial){
    setMode(next)
    include([]);offer(null);review(false)
    withPath(false)
    withSchema([])
    clearAccess()
    report(null)
    suggest('');setProposal(null);setApplyError('')
  }
  if(!model)return <p role="status">AI 연결이 꺼져 있습니다. 관리자에게 모델 설정을 확인해 주세요. 문서는 계속 편집할 수 있습니다.</p>
  const text=scope?.text??(mode==='selection'?range.text:mode?full:'')
  const requestPrompt=structured?prompt+'\n\n'+proposalInstruction:prompt
  const input={aiVersion:1,profileId:id,prompt:requestPrompt,body:text,context:{
    kind:rich?'rich':'markdown',source:dirty||!doc.id?'draft':'saved',mode:mode||'document',
    excerpts:excerpts.length?excerpts:undefined,
    metadata:usePath?context:undefined,schemaParts:parts.length?parts:undefined
  }}
  if(doc.id)input.base={id:doc.id,rev:doc.rev}
  if(retrieve)input.retrieval={documents:selected.map(({id,rev})=>({id,rev,...past[id]?{version:past[id]}:{}})),
    ...extended?{extended:true}:{},...related?{related:true,images}:{},search:!!selected.length&&search}
  const preview=material(input,ai.contextOptions)
  if(retrieve)preview.documents=selected.map(({id,title,rev})=>({title,rev,...past[id]?{past:past[id]}:{}}))
  const {limit,output}=ai.contextOptions.budgets[id]
  const tools=retrieve?definitions(parts,input.retrieval,ai.contextOptions.limit):undefined
  const projected=retrieve?{...preview,documents:preview.documents.map(d=>({docRef:'_'.repeat(22),...d}))}:preview
  const cost=estimate(messagesFor(projected),tools)
  const chars=text.length+excerpts.reduce((n,e)=>n+e.text.length,0)
  const over=chars>60000||(limit!==null&&cost>limit)
  const extra=parts.length+Number(usePath)+excerpts.length+Number(retrieve)
  const library=list.filter(d=>!d.trashed)
  const validVersions=selected.every(({id,rev})=>past[id]===undefined||(Number.isSafeInteger(past[id])&&past[id]>0&&past[id]<rev))
  const canSend=validVersions&&mode&&!over&&requestPrompt.length<=2000&&prompt.trim()&&(!usePath||context)&&(!retrieve||selected.length||parts.length)
  async function request(){
    reset()
    if(!capture.valid())throw Error('편집본이 바뀌었습니다. 다시 선택하세요.')
    const controller=new AbortController()
    pending.current=controller
    try{
      const result=await api('assist',input,controller.signal)
      if(capture.valid()&&!controller.signal.aborted){
        if(scope)setProposal({value:parseProposal(result.answer,scope,capture.basis),mode})
        else suggest(result.answer)
        report(result)
      }
    }catch(e){
      if(!controller.signal.aborted)throw e
    }finally{pending.current=null}
  }
  async function reviewProposal(selected){
    markApplying(true);setApplyError('')
    try{await applyProposal(capture,proposal.mode,proposal.value,selected)}
    catch(error){setApplyError(error.message)}
    finally{markApplying(false)}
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
        <div className="ai-docs">{library.map((d,i)=><label key={d.id}>
          <input type="checkbox" checked={selected.includes(d)} disabled={!selected.includes(d)&&selected.length>=10}
            onChange={e=>{
              choose(e.target.checked?[...selected,d]:selected.filter(item=>item!==d))
              enableSearch(false);permit({});relate(false);describe(false);extend(false)
            }}/>목록 {i+1} · {d.title} · v{d.rev} · {new Date(d.updated).toLocaleString('ko-KR')}
        </label>)}</div>
        {!!selected.length&&<label><input type="checkbox" checked={extended}
          onChange={e=>{extend(e.target.checked);permit({});relate(false);describe(false)}}/>문서 관계·표 구조·버전 조회와 근거 확인</label>}
        {extended&&<>
          <small>선택한 최신본만 조회합니다. 과거 본문도 비교하려면 문서별로 이전 버전을 지정하세요.</small>
          {selected.map(({id,title,rev})=>rev>1&&<label key={id}>목록 {library.findIndex(d=>d.id===id)+1}. {title} · v{rev}와 비교할 이전 버전
            <input type="number" min="1" max={rev-1} value={past[id]??''} placeholder="선택 안 함"
              onChange={e=>permit({...past,[id]:e.target.value?Number(e.target.value):undefined})}/></label>)}
        </>}
        {ai.contextOptions.search&&<label><input type="checkbox" checked={search} disabled={!selected.length}
          onChange={e=>{enableSearch(e.target.checked);relate(false);describe(false)}}/>제목·본문·태그 검색 허용</label>}
        {extended&&search&&<label><input type="checkbox" checked={related}
          onChange={e=>{relate(e.target.checked);describe(false)}}/>관련 문서 검색 허용</label>}
        {related&&<>
          <small>제목과 앞쪽 본문을 문서당 최대 256블록·12,000자까지 기기에서 검색합니다.</small>
          <label><input type="checkbox" checked={images} onChange={e=>describe(e.target.checked)}/>서식 그림의 대체 텍스트·설명 포함</label>
        </>}
      </>}
    </fieldset>}
    <fieldset disabled={busy}>
      <legend>제안 형식</legend>
      <label><input type="checkbox" checked={structured}
        onChange={event=>{enableStructure(event.target.checked);reset(mode)}}/>변경점 검토용 구조화 제안 요청</label>
      {structured&&<small>허용한 본문 안에서 글자를 추가·교체·삭제하는 JSON을 요청합니다. 검토 뒤 고른 변경만 초안에 적용합니다.</small>}
    </fieldset>
    <details><summary>전송 내용 미리보기</summary>
      <div className="context">{JSON.stringify(preview,null,2)}</div>
    </details>
    <textarea disabled={busy} aria-label="AI 요청" value={prompt} maxLength={2000} onChange={e=>ask(e.target.value)}/>
    {structured&&requestPrompt.length>2000&&<p role="status">형식 지시를 포함한 요청이 2,000자를 넘습니다. 요청문을 줄이세요.</p>}
    <div className={'ai-cost'+(over?' over':'')} aria-live="polite">
      {limit===null?'모델 한도 미확인':'추정 입력 '+cost.toLocaleString()+' / '+limit.toLocaleString()+' 토큰'}
      {output&&' · 출력 예약 '+output.toLocaleString()}
      {over&&<><p>{chars>60000?(chars-60000).toLocaleString()+'자':(cost-limit).toLocaleString()+' 토큰'} 초과 · 추가 자료를 빼거나 본문 일부를 선택하세요. 자동으로 자르지 않습니다.</p>
        {extra>0&&<button disabled={busy} onClick={()=>{reset();review(true)}}>추가 자료 {extra}개 제외하고 다시 확인</button>}</>}
      {confirming&&!over&&<p>추가 자료를 제외했습니다. 미리보기를 확인하고 제안 요청을 누르세요.</p>}
    </div>
    {requesting?<button onClick={()=>{pending.current?.abort();reset()}}>요청 취소</button>:
      <button ref={trigger} disabled={busy||!canSend} className="primary" onClick={()=>run(request)}>제안 요청</button>}
    {result?.usage&&<small className="ai-usage">누적 추정 입력 {result.usage.reduce((n,u)=>n+u.estimated,0).toLocaleString()} 토큰 ·
      {result.usage.every(u=>Number.isInteger(u.input)&&Number.isInteger(u.output))?
        ' 모델 보고 입력 '+result.usage.reduce((n,u)=>n+u.input,0)+' / 출력 '+result.usage.reduce((n,u)=>n+u.output,0):' 모델 사용량 미확인'}</small>}
    {!!result?.sources?.length&&<p>조회한 저장본 · {result.sources.map(d=>d.title+' v'+d.rev).join(', ')}</p>}
    {!validVersions&&<p role="alert">현재보다 이전 버전을 양의 정수로 입력하세요.</p>}
    {result?.evidence&&<Evidence items={result.evidence}/>}
    {result?.truncated&&<p role="status">한도를 넘어 일부 조회 항목을 제외했습니다.</p>}
    {applyError&&<p role="alert">{applyError}</p>}
    {proposal&&<ProposalPreview proposal={proposal.value} rich={rich} busy={busy}
      apply={reviewProposal} cancel={()=>{setProposal(null);setApplyError('');trigger.current?.focus()}}/>}
    {answer&&<>{result?.evidence?<article className="context">{answer}</article>:<Page inertLinks doc={{title:"제안",body:answer}}/>}
      <button disabled={busy||(!rich&&full.length+answer.length+2>500000)} onClick={()=>{if(capture.valid())append(answer)}}>본문 끝에 추가</button></>}
  </>
}
