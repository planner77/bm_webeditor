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
  const context=documentPath(doc,list)
  function reset(){
    withPath(false)
    withSchema([])
    suggest('')
  }
  const [text]=useState(()=>rich?plain(content().document.blocks):doc.body)
  const input={aiVersion:1,profileId:id,prompt,body:text,context:{
    kind:rich?'rich':'markdown',source:dirty||!doc.id?'draft':'saved',mode:'document',
    metadata:usePath?context:undefined,schemaParts:parts.length?parts:undefined
  }}
  async function request(){
    reset()
    if(text.length>60000)throw Error('본문을 60,000자 이내로 줄여 주세요.')
    const controller=new AbortController()
    pending.current=controller
    try{
      const result=await api('assist',input,controller.signal)
      if(!controller.signal.aborted)suggest(result.answer)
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
    <details><summary>전송 내용 미리보기</summary>
      <div className="context">{JSON.stringify(material(input,ai.contextOptions),null,2)}</div>
    </details>
    <textarea disabled={busy} aria-label="AI 요청" value={prompt} maxLength={2000} onChange={e=>ask(e.target.value)}/>
    {busy?<button onClick={()=>{pending.current?.abort();reset()}}>요청 취소</button>:
      <button disabled={!prompt.trim()||(usePath&&!context)} className="primary" onClick={()=>run(request)}>제안 요청</button>}
    {answer&&<><Page doc={{title:"제안",body:answer}}/>
      <button disabled={busy||doc.body.length+answer.length+2>500000} onClick={()=>append(answer)}>본문 끝에 추가</button></>}
  </>
}
