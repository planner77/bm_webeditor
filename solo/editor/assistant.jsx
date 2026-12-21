import React,{useState} from 'react'
import {api} from './start.mjs'
import {plain} from '../document/views/index.mjs'
import {documentPath,siteSchema} from '../context.mjs'

export function Assistant({Page,ai,doc,list,busy,pending,run,rich,content,append}){
  const [id,select]=useState(ai.defaultProfileId)
  const model=ai.profiles?.find(m=>m.id===id)
  const [prompt,ask]=useState('핵심 내용을 요약하고 후속 조치를 정리해 주세요.')
  const [answer,suggest]=useState('')
  const [usePath,withPath]=useState(false),[schema,withSchema]=useState(false)
  const context=documentPath(doc,list)
  function reset(){
    withPath(false)
    withSchema(false)
    suggest('')
  }
  async function request(){
    const text=rich?plain(content().document.blocks):doc.body
    const input={aiVersion:1,profileId:id,prompt,body:text,includeSchema:schema,documentContext:usePath?context:undefined}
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
    <p>현재 편집본 텍스트와 요청을 보냅니다.</p>
    <fieldset disabled={busy}>
      <legend>이번 요청에 추가할 문맥</legend>
      <label><input type="checkbox" checked={usePath} disabled={!context} onChange={e=>withPath(e.target.checked)}/>문서 경로·제목·태그</label>
      {!context&&<small>문서 위치를 확인하세요. 상위 경로는 16단계까지 지원합니다.</small>}
      {usePath&&context&&<p className="context">{JSON.stringify(context,null,2)}</p>}
      <label><input type="checkbox" checked={schema} onChange={e=>withSchema(e.target.checked)}/>사이트 구조·문서 스키마 설명</label>
      {schema&&<p className="context">{Object.values(siteSchema).join('\n')}</p>}
    </fieldset>
    <textarea disabled={busy} aria-label="AI 요청" value={prompt} maxLength={2000} onChange={e=>ask(e.target.value)}/>
    {busy?<button onClick={()=>{pending.current?.abort();reset()}}>요청 취소</button>:
      <button disabled={!prompt.trim()||(usePath&&!context)} className="primary" onClick={()=>run(request)}>제안 요청</button>}
    {answer&&<><Page doc={{title:"제안",body:answer}}/>
      <button disabled={busy||doc.body.length+answer.length+2>500000} onClick={()=>append(answer)}>본문 끝에 추가</button></>}
  </>
}
