import {editing,tableActions,selection as cells,tableState} from './commands.mjs'
import {Node,Mark,getSchema} from '@tiptap/core'
import {EditorState,Plugin,TextSelection} from '@tiptap/pm/state'
import {Fragment,Slice} from '@tiptap/pm/model'
import {ReplaceStep} from '@tiptap/pm/transform'
import {EditorView,Decoration,DecorationSet} from '@tiptap/pm/view'
import {keymap} from '@tiptap/pm/keymap'
import {baseKeymap,toggleMark,wrapIn,chainCommands,newlineInCode} from '@tiptap/pm/commands'
import {history,undo,redo,closeHistory} from '@tiptap/pm/history'
import {searchProjection,numbers,inOrder} from '../document/views/index.mjs'
import {validateDocument,limits} from '../document/model/index.mjs'
import {validateTextBoundary} from './proposal.mjs'
import {grid,resize,rectangle,changeAxis,changeRange,uid,clipboardTable,tsv,paragraph} from './table.mjs'

const children={notes:'definitions',definition:'content',list:'items',item:'blocks',quote:'blocks',table:'rows',row:'cells',cell:'blocks'}
const wrappers={notes:'definition',list:'item',table:'row',row:'cell'}
function node(value,as){
  const type=as||value.type
  const {type:ignored,...meta}=value
  if(type==='text')return {type,text:value.text,marks:value.marks?.map(({type,...data})=>({type,attrs:{meta:data}}))}
  const slot=children[type]||'content'
  if(type==='row'){
    meta.order=meta.cells.map(c=>c.id)
    meta.cells=meta.cells.toSorted((a,b)=>a.col-b.col)
  }
  let content=meta[slot]?.map(v=>node(v,wrappers[type]))
  delete meta[slot]
  if(type==='codeBlock'){
    content=meta.text?[{type:'text',text:meta.text}]:[]
    delete meta.text
  }
  return {type,attrs:{meta},content}
}
function model({type,attrs,text,content=[],marks}){
  if(type==='text')return {type,text,...marks?.length?{marks:marks.map(m=>({type:m.type,...m.attrs.meta}))}:{}}
  if(type==='hardBreak')return {type}
  const value={...['item','row','cell','definition'].includes(type)?{}:{type},...attrs?.meta}
  if(type==='codeBlock')value.text=content.map(t=>t.text).join('')
  if(children[type]||['paragraph','heading'].includes(type))value[children[type]||'content']=content.map(model)
  if(type==='row'){
    const order=new Map(value.order.map((id,i)=>[id,i]))
    value.cells.sort((a,b)=>order.get(a.id)-order.get(b.id))
    delete value.order
  }
  return value
}
const tags={notes:'section',definition:'div',noteRef:'sup',superscript:'sup',subscript:'sub',paragraph:'p',hardBreak:'br',quote:'blockquote',codeBlock:'pre',item:'li',rule:'hr',row:'tr',
  image:'div',attachment:'div',tableRef:'div',placeholder:'div',bold:'strong',italic:'em',strike:'s',
  underline:'u',inlineCode:'code',textStyle:'span'}
function dom(type,m={},read=false){
  const tag=type==='heading'?'h'+m.level:type==='list'?m.kind==='ordered'?'ol':'ul':
    type==='cell'?m.header?'th':'td':type==='link'?read?'a':'span':tags[type]||type
  const el=document.createElement(tag)
  let contentDOM=el
  if(type==='notes'){
    el.className='endnotes'
    el.setAttribute('aria-label','미주')
  }
  if(type==='definition'||type==='noteRef'){
    const button=document.createElement('button')
    button.type='button'
    button.className=type==='definition'?'return-ref':'note-ref'
    button.contentEditable='false'
    el.append(button)
    if(type==='definition'){
      el.className='note-body'
      contentDOM=document.createElement('p')
      el.append(contentDOM)
    }
  }
  if(type==='link'){
    el.className='hyperlink'
    if(read){el.href=m.href;el.rel='noreferrer noopener';el.target='_blank'}
  }
  if(type==='table'){
    const group=document.createElement('colgroup')
    for(const w of m.columns){
      const col=document.createElement('col')
      if(w)col.style.width=w+'px'
      group.append(col)
    }
    el.append(group)
    contentDOM=el.createTBody()
  }
  if(type==='cell'){
    el.colSpan=m.colspan
    el.rowSpan=m.rowspan
    if(m.border)el.style.border=m.border==='none'?'none':m.border+' solid currentColor'
  }
  if(m.start)el.start=m.start
  if(m.checked!==undefined)el.dataset.checked=String(m.checked)
  if(m.height&&type==='row')el.style.height=m.height+'px'
  if(m.font)el.style.fontFamily={serif:'serif',sans:'sans-serif',mono:'monospace'}[m.font]
  if(m.size)el.style.fontSize=m.size+'px'
  if(m.indent)el.style.paddingInlineStart=m.indent+'em'
  if(m.align)el.style.textAlign=m.align
  if(m.lineHeight)el.style.lineHeight=m.lineHeight
  if(m.verticalAlign)el.style.verticalAlign=m.verticalAlign
  if(m.color)el.style.color=m.color
  if(m.fill||m.background)el.style.backgroundColor=m.fill||m.background
  if(['image','attachment','tableRef','placeholder'].includes(type)){
    el.className='unresolved'
    el.textContent=m.label||(type==='tableRef'?'연결되지 않은 표 · 버전 '+m.revision:
      '미연결 '+(type==='image'?'이미지':'첨부')+' · '+m.alt+(m.caption?' — '+m.caption:''))
  }
  return {dom:el,contentDOM}
}
function picture(m,edit){
  if(!/^pic_[a-f0-9]{48}$/.test(m.assetId))return dom('image',m)
  const figure=document.createElement('figure')
  figure.className='picture'
  const img=document.createElement('img')
  img.alt=m.alt
  img.draggable=false
  img.addEventListener('error',()=>{img.alt='이미지를 불러올 수 없습니다. '+m.alt})
  img.src='/images/'+m.assetId
  figure.append(img)
  if(m.caption){
    const caption=document.createElement('figcaption')
    caption.textContent=m.caption
    figure.append(caption)
  }
  if(edit){
    const button=document.createElement('button')
    button.type='button'
    button.textContent=m.caption?'캡션 편집':'캡션 추가'
    button.onclick=()=>edit(m)
    figure.append(button)
  }
  return {dom:figure,stopEvent:e=>e.target.closest('button')!==null,ignoreMutation:()=>true}
}
function labelNote(el,type,number){
  const back=type==='definition',button=el.firstChild
  button.textContent=back?number+'. ↩':String(number)
  button.setAttribute('aria-label',back?'미주 '+number+' 본문으로':'미주 '+number+' 보기')
  return button
}
export function render(blocks,owner=false){
  const order=numbers(blocks),pairs=new Map()
  const fragment=document.createDocumentFragment()
  function append(parent,b,as){
    if(b.type==='text'){
      let target=parent
      for(const mark of b.marks??[]){
        const markNode=dom(mark.type,mark,true).dom
        target.append(markNode)
        target=markNode
      }
      target.append(b.text)
      return
    }
    const type=as||b.type
    const {dom:el,contentDOM}=owner&&type==='image'?picture(b):dom(type,b,true)
    parent.append(el)
    if(type==='noteRef'||type==='definition'){
      const index=b.number??order.get(b.noteId)
      const button=labelNote(el,type,index)
      if(type==='noteRef')pairs.set(index,button)
      else{
        const ref=pairs.get(index)
        ref.onclick=()=>button.focus()
        button.onclick=()=>ref.focus()
      }
    }
    if(type==='codeBlock')el.textContent=b.text
    const parts=type==='notes'&&order.size?inOrder(b.definitions,order):type==='row'?b.cells.toSorted((a,b)=>a.col-b.col):b[children[type]||'content']??[]
    for(const child of parts)append(contentDOM,child,wrappers[type])
  }
  for(const b of blocks)append(fragment,b)
  return fragment
}
const attributes=()=>({meta:{default:null,rendered:false}})
const nodes={noteRef:null,notes:'definition+',definition:'(text | hardBreak)*',paragraph:'inline*',heading:'inline*',quote:'block+',list:'item+',item:'block+',codeBlock:'text*',
  table:'row+',row:'cell*',cell:'block+',rule:null,hardBreak:null,image:null,attachment:null,tableRef:null}
const scripts=['subscript','superscript']
const marks=['bold','inlineCode','italic','link','strike','textStyle','underline',...scripts]
const schema=getSchema([
  Node.create({name:'doc',topNode:true,content:'block+ notes?'}),
  Node.create({name:'text',group:'inline'}),
  ...Object.entries(nodes).map(([name,content])=>Node.create({
    name,content:content??undefined,inline:['hardBreak','noteRef'].includes(name),atom:!content,
    group:['hardBreak','noteRef'].includes(name)?'inline':['notes','definition','row','cell','item'].includes(name)?undefined:'block',
    isolating:['cell','table','definition','notes'].includes(name),code:name==='codeBlock',marks:name==='codeBlock'?'':name==='definition'?marks.filter(m=>m!=='link').join(' '):undefined,
    addAttributes:attributes,renderHTML({node}){
      const spec=dom(name,node.attrs.meta??{})
      return content?spec:spec.dom
    }
  })),
  ...marks.map(name=>Mark.create({name,excludes:scripts.includes(name)?scripts.join(' '):name,addAttributes:attributes,inclusive:name!=='link',
    renderHTML:({mark})=>dom(name,mark.attrs.meta??{})}))
])
function notePositions(doc){
  const refs=new Map(),defs=new Map()
  doc.descendants((n,pos)=>{
    if(n.type.name==='noteRef')refs.set(n.attrs.meta.noteId,pos)
    if(n.type.name==='definition')defs.set(n.attrs.meta.noteId,pos)
  })
  return {refs,defs}
}
function sectionStart(doc){
  return doc.content.size-(doc.lastChild.type.name==='notes'?doc.lastChild.nodeSize:0)
}
function numberLabels(doc){
  if(doc.lastChild.type.name!=='notes')return DecorationSet.empty
  const {refs,defs}=notePositions(doc)
  const labels=[]
  let number=0
  for(const [id,pos] of refs){
    number++
    for(const start of [pos,defs.get(id)])if(start!==undefined)
      labels.push(Decoration.node(start,start+doc.nodeAt(start).nodeSize,{}, {number}))
  }
  return DecorationSet.create(doc,labels)
}
// Reconcile ordinary backspace, range deletions and table edits in the same
// history event. Never invent a missing definition or silently reassign an ID.
const pairNotes=new Plugin({
  state:{
    init:(_,s)=>numberLabels(s.doc),
    apply:(tr,prev)=>tr.docChanged?numberLabels(tr.doc):prev
  },
  props:{decorations:s=>pairNotes.getState(s)},
  appendTransaction(transactions,old,state){
    const {doc}=state
    if(!transactions.some(t=>t.docChanged)||doc.lastChild.type.name!=='notes')return
    const {refs,defs}=notePositions(doc)
    const definitions=[...refs.keys()].map(id=>doc.nodeAt(defs.get(id)))
    const tr=state.tr,start=sectionStart(doc)
    if(!definitions.length)return tr.delete(start,doc.content.size)
    const next=doc.lastChild.copy(Fragment.fromArray(definitions))
    if(next.eq(doc.lastChild))return
    const active=ancestor(state,'definition'),offset=state.selection.$from.parentOffset
    tr.replaceWith(start,doc.content.size,next)
    if(active){
      const pos=notePositions(tr.doc).defs.get(active.n.attrs.meta.noteId)
      if(pos!==undefined)tr.setSelection(TextSelection.create(tr.doc,pos+1+offset))
    }
    return tr
  }
})
function documentOf(doc,minimum=1){
  let version=minimum
  doc.descendants(n=>{
    if(n.type.name==='noteRef'||n.marks.some(m=>scripts.includes(m.type.name)))version=2
  })
  const value={format:'bm.document',schemaVersion:version,blocks:doc.toJSON().content.map(model)}
  validateDocument(value)
  return value
}
const identities=new Plugin({
  appendTransaction(transactions,_,state){
    if(!transactions.some(t=>t.docChanged))return
    const seen=new Set(),tr=state.tr
    state.doc.descendants((n,pos)=>{
      if(n.isInline)return
      let meta=n.attrs.meta
      if(!meta?.id||seen.has(meta.id)){
        meta={...meta,id:uid()}
        tr.setNodeMarkup(pos,undefined,{meta})
      }
      seen.add(meta.id)
    })
    if(tr.docChanged)return tr
  },
  filterTransaction(tr){
    // Structural edits must not silently delete spans, required attributes or references.
    if(!tr.docChanged)return true
    let valid=true
    tr.doc.descendants(n=>{
      if(['cell','heading','row','list','codeBlock','table'].includes(n.type.name)&&!n.attrs.meta)valid=false
    })
    return valid
  }
})
const keys=keymap({'Mod-z':undo,'Mod-y':redo,'Shift-Mod-z':redo,'Mod-b':toggleMark(schema.marks.bold),
  'Mod-i':toggleMark(schema.marks.italic),'Shift-Enter':chainCommands(newlineInCode,(s,d)=>{
    d?.(s.tr.replaceSelectionWith(schema.nodes.hardBreak.create(),false));return true
  })})
function ancestor(state,name){
  const p=state.selection.$from
  for(let d=p.depth;d;d--)if(p.node(d).type.name===name)return {n:p.node(d),pos:p.before(d)}
}
function proposalScope(doc,from,to){
  let text='',previous
  const runs=[],order=new Map([...notePositions(doc).refs.keys()].map((id,i)=>[id,i+1]))
  doc.nodesBetween(from,to,(node,pos)=>{
    if(!node.isTextblock)return
    const start=pos+1
    const point=doc.resolve(start)
    let cell,row
    for(let d=point.depth;d;d--){
      if(point.node(d).type.name==='row')row=point.before(d)
      if(point.node(d).type.name==='cell')cell=point.before(d)
    }
    if(previous)text+=row!==undefined&&row===previous.row&&cell!==previous.cell?'\t':'\n'
    const lower=Math.max(0,from-start),upper=Math.min(to-start,node.content.size)
    if(node.type.name==='definition'&&lower===0)text+='['+order.get(node.attrs.meta.noteId)+'] '
    const addRun=(length,offset,marks)=>runs.push({
      start:text.length,end:text.length+length,pos:start+offset,offset,node,marks,table:cell!==undefined
    })
    if(!node.childCount)addRun(0,0,[])
    node.nodesBetween(lower,upper,(inline,offset)=>{
      if(inline.type.name==='noteRef')text+='['+order.get(inline.attrs.meta.noteId)+']'
      if(inline.type.name==='hardBreak')text+='\n'
      if(inline.isText){
        const left=Math.max(0,lower-offset),right=Math.min(inline.text.length,upper-offset)
        const part=inline.text.slice(left,right)
        addRun(part.length,offset+left,inline.marks)
        text+=part
      }
    })
    previous={cell,row}
    return false
  })
  return {text,resolve(start,end,replacement){
    const run=runs.find(part=>part.start<=start&&part.end>=end)
    if(!run||/[\r\n\t]/.test(replacement))throw Error()
    const lower=start-run.start,upper=end-run.start
    validateTextBoundary(run.node.textBetween(0,run.node.content.size,'','\n'),run.offset+lower,run.offset+upper)
    return {from:run.pos+lower,to:run.pos+upper,marks:run.marks,table:run.table}
  }}
}
function activeTable(state){
  const p=state.selection.$from
  const table=ancestor(state,'table')
  if(!table||!p.sameParent(state.selection.$to)&&state.selection.to>=table.pos+table.n.nodeSize)return
  return {table:table.n,start:table.pos,end:table.pos+table.n.nodeSize}
}
function addParagraph(tr,pos){
  return tr.insert(pos,schema.nodeFromJSON(node(paragraph(''))))
}
function insertTable(state,dispatch,value){
  const table=schema.nodeFromJSON(node(value))
  const tr=closeHistory(state.tr).replaceSelectionWith(table,false)
  let start
  tr.doc.forEach((child,pos)=>{if(child===table)start=pos})
  if(start!==undefined){
    if(start+table.nodeSize===tr.doc.content.size)addParagraph(tr,tr.doc.content.size)
    tr.setSelection(TextSelection.near(tr.doc.resolve(start+1)))
  }
  dispatch(tr.setMeta('checkStructure',true).scrollIntoView())
}
function leaveTable(state,dispatch,before=false){
  const range=activeTable(state)
  if(!range)return false
  const tr=closeHistory(state.tr)
  const pos=before?range.start:range.end
  const adjacent=before?tr.doc.resolve(pos).nodeBefore:tr.doc.nodeAt(pos)
  if(!adjacent?.isTextblock)addParagraph(tr,pos)
  const cursor=before&&adjacent?.isTextblock?pos-1:pos+1
  tr.setSelection(TextSelection.create(tr.doc,cursor))
  dispatch(tr.setMeta('checkStructure',true).scrollIntoView())
  return true
}
const actions=['insertNote','deleteNote','goNote','aboveTable','belowTable',...marks,'undo','redo','heading','paragraph','align','list','quote','codeBlock','table',
  'dimension','append',...[...editing,...tableActions].map(([name])=>name).filter(name=>name!=='details')]
export function createAdapter(element,onError=()=>{},tableContext=()=>{},images,openMenu=()=>{},allowV2=true){
  const listeners=new Set()
  let view,original,initial,minimum=1,readOnly=false,dead=false
  function currentNote(s){
    const p=s.selection.$from
    // Returning from a definition puts the caret immediately after its reference.
    const atom=[p.nodeBefore,p.nodeAfter].find(n=>n?.type.name==='noteRef')
    return ancestor(s,'definition')?.n.attrs.meta.noteId??atom?.attrs.meta.noteId
  }
  function jump(id,back){
    const {refs,defs}=notePositions(view.state.doc)
    const pos=(back?refs:defs).get(id)
    if(pos===undefined)return false
    const tr=view.state.tr
    view.dispatch(tr.setSelection(TextSelection.create(tr.doc,pos+1)).scrollIntoView())
    view.focus()
    return true
  }
  function noteView(n,v,getPos,decorations){
    const type=n.type.name,id=n.attrs.meta.noteId
    const spec=dom(type)
    const label=items=>labelNote(spec.dom,type,items.find(item=>item.spec.number)?.spec.number??'')
    const button=label(decorations)
    button.onclick=()=>jump(id,type==='definition')
    return {dom:spec.dom,update(next,items){
      if(next.attrs.meta.noteId!==id)return false
      label(items)
      return true
    },contentDOM:type==='definition'?spec.contentDOM:undefined,stopEvent:e=>button.contains(e.target),ignoreMutation:m=>m.type!=='selection'&&(type==='noteRef'||button.contains(m.target))}
  }
  function noteCommand(s,action){
    const id=currentNote(s),tr=closeHistory(s.tr)
    if(action==='goNote')return jump(id,!!ancestor(s,'definition'))
    if(action==='deleteNote'){
      const pos=notePositions(s.doc).refs.get(id)
      tr.delete(pos,pos+1)
      tr.setSelection(TextSelection.create(tr.doc,pos))
    }else{
      const noteId=uid()
      tr.insert(s.selection.to,schema.nodes.noteRef.create({meta:{noteId}}))
      const def=schema.nodes.definition.create({meta:{id:uid(),noteId}})
      const end=tr.doc.content.size
      if(tr.doc.lastChild.type.name==='notes')tr.insert(end-1,def)
      else tr.insert(end,schema.nodes.notes.create({meta:{id:uid()}},def))
      tr.setSelection(TextSelection.create(tr.doc,notePositions(tr.doc).defs.get(noteId)+1))
    }
    view.dispatch(tr.setMeta('checkStructure',true).scrollIntoView())
    return true
  }
  function context(){
    if(dead||!view||readOnly||view.composing)return {enabled:new Set()}
    const s=view.state,cell=ancestor(s,'cell'),table=ancestor(s,'table'),range=cells.getState(s)
    const status=cell?tableState(model(table.n.toJSON()),cell.n.attrs.meta.id,range):{enabled:new Set(['table'])}
    const {enabled}=status
    for(const id of ['details','paste'])enabled.add(id)
    if(!s.selection.empty||range)enabled.add('copyText')
    if(!range&&canCut(s))enabled.add('cutText')
    if(undo(s))enabled.add('undo')
    if(redo(s))enabled.add('redo')
    const inNote=!!ancestor(s,'definition')
    if(inNote)enabled.delete('table')
    if(allowV2&&['paragraph','heading'].includes(s.selection.$to.parent.type.name)&&
      (s.doc.lastChild.type.name!=='notes'||s.doc.lastChild.childCount<1000))enabled.add('insertNote')
    if(currentNote(s)){enabled.add('deleteNote');enabled.add('goNote')}
    const pressed={header:!!status.header}
    for(const name of marks){
      const mark=schema.marks[name],{from,to,empty,$from}=s.selection
      if((allowV2||!scripts.includes(name))&&$from.parent.type.allowsMarkType(mark))enabled.add(name)
      pressed[name]=empty?!!mark.isInSet(s.storedMarks??$from.marks()):s.doc.rangeHasMark(from,to,mark)
      if(!empty&&pressed[name]&&scripts.includes(name))s.doc.nodesBetween(from,to,n=>{
        if(n.isText&&!mark.isInSet(n.marks))pressed[name]='mixed'
      })
    }
    return {inNote,enabled,pressed,inTable:!!cell,range}
  }
  function refresh(){tableContext(context())}
  function positions(state){
    const table=ancestor(state,'table'),items=[]
    table?.n.descendants((child,pos)=>{
      if(child.type.name==='cell'){items.push({id:child.attrs.meta.id,pos:table.pos+pos+2});return false}
    })
    return items
  }
  function move(state,back){
    const cell=ancestor(state,'cell')
    if(!cell)return false
    const list=positions(state),i=list.findIndex(x=>x.id===cell.n.attrs.meta.id)
    const next=list[i+(back?-1:1)]
    if(!next)return leaveTable(state,view.dispatch,back)
    view.dispatch(state.tr.setSelection(TextSelection.near(state.doc.resolve(next.pos))).scrollIntoView())
    return true
  }
  function selectedText(s,whole=false){
    const range=cells.getState(s)
    if(range||whole){
      const order=new Map([...notePositions(s.doc).refs.keys()].map((id,i)=>[id,i+1]))
      return tsv(model(ancestor(s,'table').n.toJSON()),whole?undefined:range,order)
    }
    const {from,to}=s.selection
    const text=proposalScope(s.doc,from,to).text
    return text.replace(/(^|[\n\t])([^\n\t]*)/g,(_,sep,v)=>sep+(/^\s*[=+@-]/.test(v)?"'"+v:v))
  }
  function canCut({selection:{empty,from,to,$from,$to},doc}){
    if(empty||!$from.parent.isTextblock||!$from.sameParent($to))return false
    let textOnly=true
    doc.nodesBetween(from,to,n=>{if(n.isInline&&!n.isText)textOnly=false})
    return textOnly
  }
  function cut(s){
    if(!context().enabled.has('cutText'))return
    view.dispatch(closeHistory(s.tr).deleteSelection().setMeta('checkStructure',true))
  }
  function paste(s,html,text,files){
    const table=clipboardTable(html,text)
    if(table){
      if(ancestor(s,'cell')||ancestor(s,'definition'))throw Error()
      insertTable(s,view.dispatch,table)
      onError('표 표시값을 붙였습니다. 수식·외부 자산·일부 서식은 제외했습니다.')
    }else if(images&&files.length){
      if(files.length!==1)throw Error()
      images.insert(files[0])
    }else if(text)view.dispatch(closeHistory(s.tr).insertText(text).setMeta('checkStructure',true))
    else throw Error()
  }
  function nativeCopy(v,e){
    const s=v.state
    if(!cells.getState(s)&&s.selection.empty)return false
    e.preventDefault()
    if(!e.clipboardData||v.composing)return true
    if(e.type==='cut'&&!context().enabled.has('cutText')){
      if(!readOnly)onError('잘라내기는 한 문단의 텍스트만 지원합니다. 미주 참조는 복사를 사용하세요.')
      return true
    }
    e.clipboardData.setData('text/plain',selectedText(s))
    if(e.type==='cut'&&!readOnly)cut(s)
    return true
  }
  async function clipboard(action,s){
    const current=()=>!dead&&!readOnly&&!view.composing&&view.state===s
    try{
      if(!window.isSecureContext||!navigator.clipboard)throw Error()
      if(action==='paste'){
        const cb=navigator.clipboard
        let html='',text='',files=[]
        if(cb.read){
          const items=await cb.read()
          if(items.length!==1)throw Error()
          const item=items[0]
          for(const type of ['text/plain','text/html','image/png']){
            if(!item.types.includes(type))continue
            const blob=await item.getType(type)
            if(type==='image/png')files.push(new File([blob],'image.png',{type}))
            else if(blob.size>limits.bytes)throw Error()
            else if(type==='text/html')html=await blob.text()
            else text=await blob.text()
          }
        }else text=await cb.readText()
        if(current())paste(s,html,text,files)
      }else{
        await navigator.clipboard.writeText(selectedText(s,action==='copy'))
        if(current()&&action==='cutText')cut(s)
      }
    }catch{if(current())onError('클립보드 권한과 입력 형식을 확인하세요. Ctrl+C, Ctrl+X, Ctrl+V를 사용할 수 있습니다.')}
  }
  function menu(v,e,keyboard){
    if(readOnly||v.composing||e.isComposing||e.target.closest('button'))return false
    if(!keyboard){
      const point=v.posAtCoords({left:e.clientX,top:e.clientY})
      if(!point)return false
      const s=v.state,{from,to}=s.selection
      if(!e.target.closest('.selected-cell')&&(point.pos<from||point.pos>to))
        v.dispatch(s.tr.setSelection(TextSelection.near(s.doc.resolve(point.pos))))
    }
    e.preventDefault()
    const pos=v.coordsAtPos(v.state.selection.from)
    openMenu({x:keyboard?pos.left:e.clientX,y:keyboard?pos.bottom:e.clientY,state:v.state})
    return true
  }
  function load(content){
    if(dead||content.kind!=='rich')throw Error('FORMAT')
    validateDocument(content.document)
    const blocks=content.document.blocks,order=numbers(blocks)
    const doc=schema.nodeFromJSON({type:'doc',content:blocks.map(b=>node(b.definitions?
      {...b,definitions:inOrder(b.definitions,order)}:b))})
    doc.check()
    documentOf(doc)
    minimum=content.document.schemaVersion
    original=structuredClone(content)
    initial=doc
    view?.destroy()
    view=new EditorView(element,{
      nodeViews:{noteRef:noteView,definition:noteView,...images?{image:n=>picture(n.attrs.meta,images.edit)}:{}},
      state:EditorState.create({doc,plugins:[identities,pairNotes,cells,history(),keys,keymap(baseKeymap)]}),
      editable:()=>!readOnly,attributes:{role:'textbox','aria-label':'서식 본문','aria-multiline':'true',spellcheck:'false'},
      dispatchTransaction(tr){
        let state
        try{
          state=this.state.apply(tr)
          if(tr.docChanged&&(state.doc.lastChild.type.name==='notes'||this.state.doc.lastChild.type.name==='notes')){
            state.doc.check()
            documentOf(state.doc)
          }
        }catch{onError('미주와 참조를 함께 유지해야 합니다.');return}
        if(tr.getMeta('checkStructure')&&tr.docChanged){
          state.doc.check()
          if(searchProjection(documentOf(state.doc),()=>{}).length>limits.text)throw Error('TEXT')
          // Keep the first keystroke after leaving the table independently undoable.
          state=state.apply(closeHistory(state.tr))
        }
        const changed=state.doc!==this.state.doc
        this.updateState(state)
        refresh()
        if(changed)for(const fn of listeners)fn()
      },
      handleKeyDown(v,e){
        if(readOnly||v.composing||e.isComposing)return false
        if(e.key==='ContextMenu'||e.key==='F10'&&e.shiftKey)return menu(v,e,true)
        if(e.key==='Tab'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
          try{return move(v.state,e.shiftKey)}catch{onError('표 경계를 이동할 수 없습니다.');return true}
        }
        if(e.key!=='ArrowDown'||e.shiftKey||e.ctrlKey||e.altKey||e.metaKey)return false
        const range=activeTable(v.state)
        const {selection}=v.state
        if(!range||!selection.empty||selection.from!==range.start+1+TextSelection.atEnd(range.table).from)return false
        try{return leaveTable(v.state,v.dispatch)}catch{onError('표 아래 문단을 만들 수 없습니다.');return true}
      },
      handleDOMEvents:{
        compositionend(v){
          // ProseMirror clears composing after the DOM handlers return.
          queueMicrotask(()=>{if(!dead&&v===view)refresh()})
          return false
        },
        copy:nativeCopy,cut:nativeCopy,contextmenu:(v,e)=>menu(v,e,false),
        mousedown(v,e){
          if(readOnly||v.composing)return false
          // Keep Chromium's delayed native selection change from replacing
          // the menu target. The contextmenu handler resolves the caret.
          if(e.button===2&&!e.target.closest('button')){
            e.preventDefault()
            return true
          }
          const s=v.state,first=ancestor(s,'cell')
          if(e.shiftKey&&first&&e.target.closest('td,th')){
            const point=v.posAtCoords({left:e.clientX,top:e.clientY})
            if(!point)return false
            const other=ancestor({selection:{$from:s.doc.resolve(point.pos)}},'cell')
            if(!other)return false
            e.preventDefault()
            try{
              const range=rectangle(model(ancestor(s,'table').n.toJSON()),first.n.attrs.meta.id,'selectCell',other.n.attrs.meta.id)
              v.dispatch(s.tr.setMeta(cells,range))
            }catch{onError('병합된 셀을 모두 포함해 선택하세요.')}
            return true
          }
          if(!e.button&&cells.getState(s))v.dispatch(s.tr.setSelection(s.selection))
          return false
        },
        drop:(_,e)=>{e.preventDefault();return true},
        paste:(v,e)=>{
          e.preventDefault()
          if(readOnly||v.composing)return true
          try{
            paste(v.state,e.clipboardData.getData('text/html'),e.clipboardData.getData('text/plain'),e.clipboardData.files)
          }catch{onError('표 범위나 입력 형식을 확인하세요.')}
          return true
        }
      }
    })
    refresh()
  }
  function command(action,arg){
    if(!view||dead||readOnly||view.composing||!actions.includes(action))return false
    const s=view.state,d=view.dispatch,p=s.selection.$from
    if(ancestor(s,'definition')&&['heading','paragraph','list','quote','table','codeBlock','link','align'].includes(action))return false
    if([...editing,...tableActions].some(([id])=>id===action)&&!context().enabled.has(action))return false
    view.focus()
    try{
      if(['insertNote','goNote','deleteNote'].includes(action))return context().enabled.has(action)&&noteCommand(s,action)
      if(['copy','copyText','cutText','paste'].includes(action)){clipboard(action,s);return true}
      if(action==='undo'||action==='redo')return (action==='undo'?undo:redo)(s,d)
      if(marks.includes(action)){
        if(scripts.includes(action)){
          if(!context().enabled.has(action))return false
          const {from,to,empty}=s.selection,mark=schema.marks[action]
          const tr=closeHistory(s.tr)
          const active=context().pressed[action]===true
          if(empty){
            for(const name of scripts)tr.removeStoredMark(schema.marks[name])
            if(!active)tr.addStoredMark(mark.create({meta:{}}))
          }else{
            for(const name of scripts)tr.removeMark(from,to,schema.marks[name])
            if(!active)s.doc.nodesBetween(from,to,(n,pos)=>{
              if(n.isText)tr.addMark(Math.max(pos,from),Math.min(pos+n.nodeSize,to),mark.create({meta:{}}))
            })
          }
          d(tr.setMeta('checkStructure',true))
          return true
        }
        const meta=arg||{}
        validateDocument({format:'bm.document',schemaVersion:1,blocks:[{...paragraph(''),content:[{type:'text',text:'a',marks:[{type:action,...meta}]}]}]})
        return toggleMark(schema.marks[action],{meta})(s,d)
      }
      if(action==='list'||action==='quote')return wrapIn(schema.nodes[action],{meta:{id:uid(),...action==='list'?{kind:'bullet'}:{}}})(s,d)
      if(action==='belowTable'||action==='aboveTable')return leaveTable(s,d,action==='aboveTable')
      if(action==='table'){
        if(ancestor(s,'cell'))return false
        insertTable(s,d,grid([['',''],['','']]))
      }else if(action==='append'){
        const tr=s.tr.insert(sectionStart(s.doc),schema.nodeFromJSON(node(paragraph(arg))))
        if(searchProjection(documentOf(tr.doc),()=>{}).length>limits.text)return false
        d(tr)
      }else if(['heading','paragraph','align','codeBlock'].includes(action)){
        if(!p.parent.isTextblock)return false
        if(action==='codeBlock'){
          let containsNotes=false
          s.doc.nodesBetween(s.selection.from,s.selection.to,n=>{
            if(n.isTextblock)n.forEach(run=>{if(run.type.name==='noteRef')containsNotes=true})
          })
          if(containsNotes)return false
        }
        const {id,level,language,...rest}=p.parent.attrs.meta
        if(action==='align'){
          if(!['start','center','end','justify'].includes(arg)||language!==undefined)return false
          d(s.tr.setNodeMarkup(p.before(),undefined,{meta:{...p.parent.attrs.meta,align:arg}}))
        }else{
          if(action==='heading'&&(!Number.isInteger(arg)||arg<1||arg>6))return false
          const tr=s.tr.setBlockType(s.selection.from,s.selection.to,schema.nodes[action],old=>{
            const {id,level,language,...style}=old.attrs.meta
            return {meta:action==='codeBlock'?{id,language:language??'text'}:{id,...style,...action==='heading'?{level:arg}:{}}}
          })
          if(!tr.docChanged)return false
          d(tr)
        }
      }else{
        const table=ancestor(s,'table'),cell=ancestor(s,'cell')
        if(!cell)return false
        const original=model(table.n.toJSON())
        const id=cell.n.attrs.meta.id,range=cells.getState(s)
        if(action.startsWith('select')){
          d(s.tr.setMeta(cells,rectangle(original,id,action)))
          return true
        }
        const tr=closeHistory(s.tr),end=table.pos+table.n.nodeSize
        if(action==='removeTable'){
          tr.replaceWith(table.pos,end,schema.nodeFromJSON(node(paragraph(''))))
          tr.setSelection(TextSelection.create(tr.doc,table.pos+1))
        }else{
          const next=/^(row|column)/.test(action)?changeAxis(original,id,action):
            range&&['merge','header','dimension'].includes(action)?changeRange(original,range,action,arg):
              resize(original,id,action==='dimension'?arg:action)
          tr.replaceWith(table.pos,end,schema.nodeFromJSON(node(next)))
          let target
          tr.doc.nodeAt(table.pos).descendants((n,pos)=>{
            if(n.type.name==='cell'&&(target===undefined||n.attrs.meta.id===id))target=table.pos+pos+2
          })
          tr.setSelection(TextSelection.near(tr.doc.resolve(target)))
        }
        d(tr.setMeta('checkStructure',true).scrollIntoView())
      }
      return true
    }catch{return false}
  }
  return {
    beginImage(){
      const basis=view.state
      return assetId=>{
        if(!images||readOnly||view.composing||ancestor(basis,'definition')||!view.state.doc.eq(basis.doc)||!view.state.selection.eq(basis.selection))return false
        const value={type:'image',id:uid(),assetId,alt:''}
        const image=schema.nodeFromJSON(node(value))
        const tr=closeHistory(view.state.tr).replaceSelectionWith(image,false)
        let end
        tr.doc.descendants((child,pos)=>{if(child===image)end=pos+child.nodeSize})
        if(!end)return false
        if(!tr.doc.resolve(end).nodeAfter?.isTextblock)addParagraph(tr,end)
        tr.setSelection(TextSelection.near(tr.doc.resolve(end+1)))
        view.dispatch(tr.setMeta('checkStructure',true).scrollIntoView())
        view.focus()
        return true
      }
    },
    editImage(meta,patch){
      if(!images||readOnly||view.composing)return false
      let start
      view.state.doc.descendants((n,pos)=>{if(n.type===schema.nodes.image&&n.attrs.meta===meta)start=pos})
      if(start===undefined)return false
      const tr=closeHistory(view.state.tr)
      if(patch)tr.setNodeMarkup(start,undefined,{meta:{...meta,...patch}})
      else tr.delete(start,start+1)
      view.dispatch(tr.setMeta('checkStructure',true))
      return true
    },
    load,command,context,basis:()=>view?.state,isCurrent:state=>view?.state.doc===state.doc&&
      view.state.selection.eq(state.selection)&&cells.getState(view.state)===cells.getState(state),capabilities:Object.freeze([...actions]),
    selection(){
      const {doc,selection:{empty,from,to}}=view.state
      if(empty)return null
      const {text}=proposalScope(doc,from,to)
      if(!text||!text.isWellFormed())throw Error()
      return {text,from,to}
    },
    proposalScope(range){
      const doc=view.state.doc
      return proposalScope(doc,range?.from??0,range?.to??doc.content.size)
    },
    applyProposal(operations){
      if(!view||dead||readOnly||view.composing)return false
      const tr=closeHistory(view.state.tr)
      try{
        for(const {from,to,before,text,marks} of operations.toReversed()){
          if(tr.doc.textBetween(from,to)!==before)return false
          const inserted=text?Fragment.from(schema.text(text,marks)):Fragment.empty
          tr.step(new ReplaceStep(from,to,new Slice(inserted,0,0)))
        }
        tr.doc.check()
        if(searchProjection(documentOf(tr.doc),()=>{}).length>limits.text)return false
        view.dispatch(tr)
        view.dispatch(closeHistory(view.state.tr))
        return true
      }catch{return false}
    },
    contextBlocks(){
      const blocks=[]
      view.state.doc.descendants((node,pos)=>{
        if(!node.isTextblock)return
        blocks.push({type:node.type.name,start:pos+1,end:pos+1+node.content.size,
          text:node.textBetween(0,node.content.size,'','\n')})
        return false
      })
      return blocks
    },
    saved(version){if(version===2)minimum=2},
    snapshot(){
      if(dead||!view)throw Error('CLOSED')
      if(view.state.doc.eq(initial)&&minimum===original.document.schemaVersion)return structuredClone(original)
      return {kind:'rich',document:documentOf(view.state.doc,minimum)}
    },
    focus:()=>view?.focus(),subscribe(fn){if(dead)throw Error('CLOSED');listeners.add(fn);return ()=>listeners.delete(fn)},
    setReadOnly(value){readOnly=!!value;view?.setProps({editable:()=>!readOnly});refresh()},
    headings(){
      const result=[]
      view.state.doc.descendants((n,pos)=>{
        if(n.type.name==='heading')result.push({key:n.attrs.meta.id,label:n.textContent,level:n.attrs.meta.level,
          el:view.nodeDOM(pos),go(){view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc,pos+1)));view.focus()}})
      })
      return result
    },
    destroy(){original=initial=null;dead=true;view?.destroy();view=null;listeners.clear()}
  }
}
