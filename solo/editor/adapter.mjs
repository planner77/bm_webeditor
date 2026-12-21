import {Node,Mark,getSchema} from '@tiptap/core'
import {EditorState,Plugin,TextSelection} from '@tiptap/pm/state'
import {Fragment,Slice} from '@tiptap/pm/model'
import {ReplaceStep} from '@tiptap/pm/transform'
import {EditorView} from '@tiptap/pm/view'
import {keymap} from '@tiptap/pm/keymap'
import {baseKeymap,toggleMark,wrapIn,chainCommands,newlineInCode} from '@tiptap/pm/commands'
import {history,undo,redo,closeHistory} from '@tiptap/pm/history'
import {searchProjection} from '../document/views/index.mjs'
import {validateDocument,limits} from '../document/model/index.mjs'
import {validateTextBoundary} from './proposal.mjs'
import {grid,resize,uid,clipboardTable,tsv,paragraph} from './table.mjs'

const children={list:'items',item:'blocks',quote:'blocks',table:'rows',row:'cells',cell:'blocks'}
const wrappers={list:'item',table:'row',row:'cell'}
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
  const value={...['item','row','cell'].includes(type)?{}:{type},...attrs?.meta}
  if(type==='codeBlock')value.text=content.map(t=>t.text).join('')
  if(children[type]||['paragraph','heading'].includes(type))value[children[type]||'content']=content.map(model)
  if(type==='row'){
    const order=new Map(value.order.map((id,i)=>[id,i]))
    value.cells.sort((a,b)=>order.get(a.id)-order.get(b.id))
    delete value.order
  }
  return value
}
const tags={paragraph:'p',hardBreak:'br',quote:'blockquote',codeBlock:'pre',item:'li',rule:'hr',row:'tr',
  image:'div',attachment:'div',tableRef:'div',placeholder:'div',bold:'strong',italic:'em',strike:'s',
  underline:'u',inlineCode:'code',textStyle:'span'}
function dom(type,m={},read=false){
  const tag=type==='heading'?'h'+m.level:type==='list'?m.kind==='ordered'?'ol':'ul':
    type==='cell'?m.header?'th':'td':type==='link'?read?'a':'span':tags[type]||type
  const el=document.createElement(tag)
  let contentDOM=el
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
export function render(blocks,owner=false){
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
    if(type==='codeBlock')el.textContent=b.text
    const parts=type==='row'?b.cells.toSorted((a,b)=>a.col-b.col):b[children[type]||'content']??[]
    for(const child of parts)append(contentDOM,child,wrappers[type])
  }
  for(const b of blocks)append(fragment,b)
  return fragment
}
const attributes=()=>({meta:{default:null,rendered:false}})
const nodes={paragraph:'inline*',heading:'inline*',quote:'block+',list:'item+',item:'block+',codeBlock:'text*',
  table:'row+',row:'cell*',cell:'block+',rule:null,hardBreak:null,image:null,attachment:null,tableRef:null}
const marks=['bold','inlineCode','italic','link','strike','textStyle','underline']
const schema=getSchema([
  Node.create({name:'doc',topNode:true,content:'block+'}),
  Node.create({name:'text',group:'inline'}),
  ...Object.entries(nodes).map(([name,content])=>Node.create({
    name,content:content??undefined,inline:name==='hardBreak',atom:!content,
    group:name==='hardBreak'?'inline':['row','cell','item'].includes(name)?undefined:'block',
    isolating:['cell','table'].includes(name),code:name==='codeBlock',marks:name==='codeBlock'?'':undefined,
    addAttributes:attributes,renderHTML({node}){
      const spec=dom(name,node.attrs.meta??{})
      return content?spec:spec.dom
    }
  })),
  ...marks.map(name=>Mark.create({name,addAttributes:attributes,inclusive:name!=='link',
    renderHTML:({mark})=>dom(name,mark.attrs.meta??{})}))
])
function documentOf(doc){
  const value={format:'bm.document',schemaVersion:1,blocks:doc.toJSON().content.map(model)}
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
  const runs=[]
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
    const addRun=(length,offset,marks)=>runs.push({
      start:text.length,end:text.length+length,pos:start+offset,offset,node,marks,table:cell!==undefined
    })
    if(!node.childCount)addRun(0,0,[])
    node.nodesBetween(lower,upper,(inline,offset)=>{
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
  if(p.depth<1||p.node(1).type!==schema.nodes.table||state.selection.$to.node(1)!==p.node(1))return
  return {table:p.node(1),start:p.before(1),end:p.after(1)}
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
const actions=['aboveTable','belowTable',...marks,'undo','redo','heading','paragraph','align','list','quote','codeBlock','table',
  'split','right','down','header','dimension','copy','append']
export function createAdapter(element,onError=()=>{},tableContext=()=>{},images){
  const listeners=new Set()
  let view,original,initial,readOnly=false,dead=false
  function load(content){
    if(dead||content.kind!=='rich')throw Error('FORMAT')
    validateDocument(content.document)
    const doc=schema.nodeFromJSON({type:'doc',content:content.document.blocks.map(b=>node(b))})
    doc.check()
    documentOf(doc)
    original=structuredClone(content)
    initial=doc
    view?.destroy()
    view=new EditorView(element,{
      nodeViews:images?{image:n=>picture(n.attrs.meta,images.edit)}:{},
      state:EditorState.create({doc,plugins:[identities,history(),keys,keymap(baseKeymap)]}),
      editable:()=>!readOnly,attributes:{role:'textbox','aria-label':'서식 본문','aria-multiline':'true',spellcheck:'false'},
      dispatchTransaction(tr){
        let state=this.state.apply(tr)
        if(tr.getMeta('checkStructure')&&tr.docChanged){
          state.doc.check()
          if(searchProjection(documentOf(state.doc),()=>{}).length>limits.text)throw Error('TEXT')
          // Keep the first keystroke after leaving the table independently undoable.
          state=state.apply(closeHistory(state.tr))
        }
        const changed=state.doc!==this.state.doc
        this.updateState(state)
        tableContext(!!activeTable(state))
        if(changed)for(const fn of listeners)fn()
      },
      handleKeyDown(v,e){
        if(readOnly||v.composing||e.isComposing||e.key!=='ArrowDown'||e.shiftKey||e.ctrlKey||e.altKey||e.metaKey)return false
        const range=activeTable(v.state)
        const {selection}=v.state
        if(!range||!selection.empty||selection.from!==range.start+1+TextSelection.atEnd(range.table).from)return false
        try{return leaveTable(v.state,v.dispatch)}catch{onError('표 아래 문단을 만들 수 없습니다.');return true}
      },
      handleDOMEvents:{
        copy:(v,e)=>{
          const table=ancestor(v.state,'table')
          if(!table||!e.clipboardData||v.state.selection.empty)return false
          const {from,to}=v.state.selection
          const text=v.state.doc.textBetween(from,to,'\n')
          const safe=text.split(/[\n\t]/).map(s=>/^\s*[=+@-]/.test(s)?"'"+s:s)
          e.preventDefault()
          e.clipboardData.setData('text/plain',safe.join(' '))
          return true
        },
        drop:(_,e)=>{e.preventDefault();return true},
        paste:(v,e)=>{
          e.preventDefault()
          if(readOnly||v.composing)return true
          try{
            const text=e.clipboardData.getData('text/plain')
            const table=clipboardTable(e.clipboardData.getData('text/html'),text)
            if(table){
              if(ancestor(v.state,'cell'))throw Error()
              insertTable(v.state,v.dispatch,table)
              onError('표 표시값을 붙였습니다. 수식·외부 자산·일부 서식은 제외했습니다.')
            }else if(images&&e.clipboardData.files.length){
              if(e.clipboardData.files.length!==1)onError('이미지는 한 번에 한 장씩 붙여 넣으세요.')
              else images.insert(e.clipboardData.files[0])
              return true
            }else if(text)v.dispatch(v.state.tr.insertText(text))
            else throw Error()
          }catch{onError('표 범위나 입력 형식을 확인하세요.')}
          return true
        }
      }
    })
    tableContext(!!activeTable(view.state))
  }
  function command(action,arg){
    if(!view||dead||readOnly||view.composing||!actions.includes(action))return false
    const s=view.state,d=view.dispatch,p=s.selection.$from
    view.focus()
    try{
      if(action==='undo'||action==='redo')return (action==='undo'?undo:redo)(s,d)
      if(marks.includes(action)){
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
        const tr=s.tr.insert(s.doc.content.size,schema.nodeFromJSON(node(paragraph(arg))))
        if(searchProjection(documentOf(tr.doc),()=>{}).length>limits.text)return false
        d(tr)
      }else if(['heading','paragraph','align','codeBlock'].includes(action)){
        if(!p.parent.isTextblock)return false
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
        if(action==='copy'){
          navigator.clipboard.writeText(tsv(original)).catch(()=>onError('복사 권한을 확인하세요.'))
          return true
        }
        const next=resize(original,cell.n.attrs.meta.id,action==='dimension'?arg:action)
        const tr=s.tr.replaceWith(table.pos,table.pos+table.n.nodeSize,schema.nodeFromJSON(node(next)))
        tr.doc.descendants((n,pos)=>{
          if(n.attrs.meta?.id===cell.n.attrs.meta.id)tr.setSelection(TextSelection.near(tr.doc.resolve(pos+1)))
        })
        d(tr)
      }
      return true
    }catch{return false}
  }
  return {
    beginImage(){
      const basis=view.state
      return assetId=>{
        if(!images||readOnly||view.composing||!view.state.doc.eq(basis.doc)||!view.state.selection.eq(basis.selection))return false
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
    load,command,capabilities:Object.freeze([...actions]),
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
    snapshot(){
      if(dead||!view)throw Error('CLOSED')
      if(view.state.doc.eq(initial))return structuredClone(original)
      return {kind:'rich',document:documentOf(view.state.doc)}
    },
    focus:()=>view?.focus(),subscribe(fn){if(dead)throw Error('CLOSED');listeners.add(fn);return ()=>listeners.delete(fn)},
    setReadOnly(value){readOnly=!!value;view?.setProps({editable:()=>!readOnly})},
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
