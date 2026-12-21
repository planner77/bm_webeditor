import {Plugin} from '@tiptap/pm/state'
import {Decoration,DecorationSet} from '@tiptap/pm/view'
import {rectangle} from './table.mjs'

export const editing=[
  ['copyText','복사','Ctrl+C'],['cutText','잘라내기','Ctrl+X'],['paste','붙여넣기','Ctrl+V'],
  ['undo','실행 취소','Ctrl+Z'],['redo','다시 실행','Ctrl+Y'],
  ['bold','굵게','Ctrl+B'],['italic','기울임','Ctrl+I'],['underline','밑줄'],['details','상세 서식']
]
export const tableActions=[
  ['rowBefore','위에 행 삽입'],['rowAfter','아래에 행 삽입'],['rowDelete','행 삭제'],
  ['columnBefore','왼쪽에 열 삽입'],['columnAfter','오른쪽에 열 삽입'],['columnDelete','열 삭제'],
  ['selectCell','셀 선택'],['selectRow','행 선택'],['selectColumn','열 선택'],['selectTable','표 선택'],
  ['merge','선택 병합'],['split','분할'],['right','오른쪽 병합'],['down','아래 병합'],
  ['header','머리글'],['details','셀 크기·정렬·테두리·음영'],['copy','표 복사'],
  ['aboveTable','표 위 문단'],['belowTable','표 아래 문단'],['removeTable','표 삭제']
]
export const selection=new Plugin({
  state:{
    init:()=>null,
    apply(tr,old){
      return tr.getMeta(selection)??(tr.docChanged||tr.selectionSet?null:old)
    }
  },
  props:{
    decorations(state){
      const range=selection.getState(state)
      if(!range)return null
      const ids=new Set(range.cells),marks=[]
      state.doc.descendants((n,pos)=>{
        if(ids.has(n.attrs.meta?.id))marks.push(Decoration.node(pos,pos+n.nodeSize,{class:'selected-cell'}))
      })
      return DecorationSet.create(state.doc,marks)
    }
  }
})
export function tableState(table,id,range){
  const enabled=new Set(tableActions.map(([name])=>name))
  const y=table.rows.findIndex(row=>row.cells.some(c=>c.id===id))
  const c=table.rows[y].cells.find(c=>c.id===id)
  const w=table.columns.length,h=table.rows.length
  if(h===1)enabled.delete('rowDelete')
  if(w===1)enabled.delete('columnDelete')
  if((h+1)*w>50000){enabled.delete('rowBefore');enabled.delete('rowAfter')}
  if(w===256||(w+1)*h>50000){enabled.delete('columnBefore');enabled.delete('columnAfter')}
  if(c.rowspan*c.colspan===1)enabled.delete('split')
  if(c.col+c.colspan===w)enabled.delete('right')
  if(y+c.rowspan===h)enabled.delete('down')
  if(!range||range.cells.length<2)enabled.delete('merge')
  for(const name of ['selectRow','selectColumn']){
    try{rectangle(table,id,name)}catch{enabled.delete(name)}
  }
  return {enabled,header:c.header}
}
