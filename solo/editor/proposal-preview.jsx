import React,{useState} from 'react'

const labels={add:'추가',replace:'교체',delete:'삭제'}

export function ProposalPreview({proposal,rich,busy,apply,cancel}){
  const [selected,choose]=useState([])
  return <fieldset disabled={busy}>
    <legend>편집 제안 검토</legend>
    <p>{rich?'표 병합, 블록과 첨부는 유지됩니다. 바뀌는 글자는 해당 위치의 서식을 따릅니다.':
      '선택한 항목의 Markdown 원문이 바뀝니다. 표, 링크와 서식의 표시 결과가 달라질 수 있습니다.'}</p>
    <ul style={{listStyle:'none',padding:0}}>
      {proposal.operations.map(({op,block,relativeFrom,before,text,table},index)=><li key={index}>
        <label><input type="checkbox" checked={selected.includes(index)}
          onChange={event=>choose(values=>event.target.checked?[...values,index]:values.filter(value=>value!==index))}/>
          {labels[op]} {index+1}{table?' · 표 셀':''}
        </label>
        <small>전송 본문 구간 {block} · 위치 {relativeFrom+1}</small>
        <div className="context">{before&&<>이전 <del>{before}</del><br/></>}{text&&<>이후 <ins>{text}</ins></>}</div>
      </li>)}
    </ul>
    <button disabled={!selected.length} className="primary" onClick={()=>apply(selected)}>선택한 변경 적용</button>{' '}
    <button onClick={cancel}>제안 버리기</button>
  </fieldset>
}
