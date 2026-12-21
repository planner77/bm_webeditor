import React,{useRef,useState} from 'react'
import {api} from './start.mjs'

// Model output never supplies targets. Only server-issued, session-bound entries
// can open a read-only excerpt without navigating away from the draft.
export function Evidence({items}){
  const [detail,show]=useState(null)
  const sequence=useRef(0)
  async function open(ref){
    const ticket=++sequence.current
    show({message:'근거를 확인하고 있습니다.'})
    try{
      const value=await api('evidence',{ref})
      if(ticket===sequence.current)show(value)
    }catch{
      if(ticket===sequence.current)show({message:'접근할 수 없거나 버전이 변경되었습니다. 다시 조회하세요.'})
    }
  }
  if(!items.length)return <p>확인된 문서 근거가 없습니다.</p>
  return <details className="evidence">
    <summary>조회한 근거 확인 ({items.length})</summary>
    <small>서버가 조회한 위치입니다. 답변 내용과 직접 대조하세요.</small>
    <div className="ai-docs">{items.map(({ref,title,rev,order},i)=>
      <button key={ref} onClick={()=>open(ref)}>{i+1}. {title} · v{rev} · {order<0?'문서 정보':'블록 '+(order+1)}</button>)}</div>
    <div aria-live="polite">{detail&&(detail.message||<>
      <strong>{detail.title} · v{detail.rev}{detail.heading&&' · '+detail.heading}</strong>
      <div className="context">{detail.text}</div>
    </>)}</div>
  </details>
}
