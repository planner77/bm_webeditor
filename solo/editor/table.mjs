import {validateDocument,limits} from '../document/model/index.mjs'
import {plain} from '../document/views/index.mjs'

export function uid(){
  const data=crypto.getRandomValues(new Uint8Array(16))
  return 'b'+Array.from(data,x=>x.toString(16).padStart(2,'0')).join('')
}
export const paragraph=text=>({type:'paragraph',id:uid(),content:text?[{type:'text',text}]:[]})
const cell=(col,text)=>({id:uid(),col,rowspan:1,colspan:1,blocks:[paragraph(text)]})
function checked(table){
  validateDocument({format:'bm.document',schemaVersion:1,blocks:[table]})
  return table
}
export function grid(matrix){
  const width=matrix[0].length
  if(!width||width>256||width*matrix.length>limits.cells)throw Error('표 크기')
  return checked({type:'table',id:uid(),columns:Array(width).fill(null),
    rows:matrix.map(row=>({id:uid(),cells:row.map((value,i)=>cell(i,value))}))})
}

// Merging concatenates all blocks in reading order. Split never guesses old boundaries.
export function resize(source,id,action){
  const table=structuredClone(source)
  const {rows,columns}=table
  const r=rows.findIndex(row=>row.cells.some(c=>c.id===id))
  const target=rows[r].cells.find(c=>c.id===id)
  const {col,rowspan,colspan}=target
  if(action==='split'){
    for(let y=r;y<r+rowspan;y++){
      for(let x=col;x<col+colspan;x++)if(x!==col||y!==r)rows[y].cells.push(cell(x,''))
      rows[y].cells.sort((a,b)=>a.col-b.col)
    }
    target.rowspan=target.colspan=1
  }else if(action==='right'||action==='down'){
    const bottom=r+rowspan+Number(action==='down'),end=col+colspan+Number(action==='right')
    for(let y=r;y<bottom;y++){
      rows[y].cells=rows[y].cells.filter(c=>{
        if(c===target||c.col<col||c.col>=end)return true
        if(y+c.rowspan>bottom||c.col+c.colspan>end)throw Error('병합 범위')
        target.blocks.push(...c.blocks)
        return false
      })
    }
    target.rowspan=bottom-r
    target.colspan=end-col
  }else if(action==='header')target.header=!target.header
  else{
    const {width,height,fill,border,align,verticalAlign}=action
    columns[col]=width
    rows[r].height=height
    Object.assign(target,{fill,border,align,verticalAlign})
  }
  return checked(table)
}

export function clipboardTable(html,text){
  if(html.length+text.length>limits.text)throw Error('입력 한도')
  if(!/<table[\s>]/i.test(html)){
    if(!text.includes('\t'))return null
    return grid(text.replace(/\r\n?/g,'\n').replace(/\n$/,'').split('\n').map(line=>line.split('\t')))
  }
  // Template content is inert. Only reconstruct an allowlist, never attach source nodes.
  const template=document.createElement('template')
  template.innerHTML=html
  const tables=template.content.querySelectorAll('table')
  if(tables.length!==1)throw Error('단일 표만 지원')
  const input=tables[0]
  template.content.querySelectorAll('script,style,iframe,object,svg,template').forEach(n=>n.remove())
  template.content.querySelectorAll('br').forEach(n=>n.replaceWith('\n'))
  const occupied=new Set(),columns=[],rows=[]
  // CSP can suppress inline CSS even on an inert template. Read data only.
  function styleOf(el){
    const values={}
    for(const item of (el.getAttribute('style')??'').split(';')){
      const [name,value]=item.split(':').map(v=>v.trim().toLowerCase())
      if(['width','height','background-color','vertical-align','text-align','border-style'].includes(name))
        values[name.replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=value
    }
    return values
  }
  const dimension=(value,unit)=>Number(value?.match(unit)?.[1])||undefined
  for(const c of input.querySelectorAll('col'))columns.push(dimension(styleOf(c).width,/^(\d+)px$/)||null)
  for(const tr of input.rows){
    const r=rows.length,cells=[]
    let col=0
    for(const td of tr.cells){
      while(occupied.has(r*256+col))col++
      const c=cell(col,td.textContent)
      for(const name of ['rowspan','colspan']){
        const value=td.getAttribute(name)??'1'
        if(!/^[1-9]\d{0,4}$/.test(value))throw Error('병합 크기')
        c[name]=Number(value)
      }
      if(c.rowspan+r>input.rows.length||col+c.colspan>256||(r+c.rowspan)*(col+c.colspan)>limits.cells)throw Error('표 한도')
      for(let y=r;y<r+c.rowspan;y++)for(let x=col;x<col+c.colspan;x++){
        const key=y*256+x
        if(occupied.has(key)||occupied.size>=limits.cells)throw Error('교차 병합')
        occupied.add(key)
      }
      if(td.tagName==='TH')c.header=true
      const style=styleOf(td)
      if(/^#[a-f0-9]{6}$/.test(style.backgroundColor))c.fill=style.backgroundColor
      const color=style.backgroundColor?.match(/^rgb\((\d+), (\d+), (\d+)\)$/)
      if(color&&color.slice(1).every(x=>Number(x)<=255))c.fill='#'+color.slice(1).map(x=>Number(x).toString(16).padStart(2,'0')).join('')
      if(['center','start','end','justify'].includes(style.textAlign))c.align=style.textAlign
      if(['top','middle','bottom'].includes(style.verticalAlign))c.verticalAlign=style.verticalAlign
      if(style.borderStyle==='solid')c.border='thin'
      const width=dimension(style.width,/^(\d+)px$/)
      if(width&&c.colspan===1)columns[col]=width
      cells.push(c)
      col+=c.colspan
      while(columns.length<col)columns.push(null)
    }
    const height=dimension(styleOf(tr).height,/^(\d+)px$/)
    rows.push({id:uid(),cells,...height?{height}:{}})
  }
  return checked({type:'table',id:uid(),columns:Array.from(columns,x=>x??null),rows})
}

export function tsv(table){
  return table.rows.map(r=>{
    const values=table.columns.map(()=>'')
    for(const c of r.cells){
      const value=plain(c.blocks).replace(/[\r\n\t]/g,' ')
      values[c.col]=/^\s*[=+@-]/.test(value)?"'"+value:value
    }
    return values.join('\t')
  }).join('\n')
}
