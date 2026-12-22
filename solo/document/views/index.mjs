// Read positions are derived, never part of the saved model.
export function numbers(blocks){
  const order=new Map()
  function walk(list){
    for(const b of list){
      if(b.content)for(const run of b.content){
        if(run.type==='noteRef')order.set(run.noteId,order.size+1)
      }
      if(b.rows)for(const row of b.rows)for(const cell of row.cells.toSorted((a,b)=>a.col-b.col))walk(cell.blocks)
      if(b.items)for(const item of b.items)walk(item.blocks)
      if(b.blocks)walk(b.blocks)
    }
  }
  walk(blocks)
  return order
}
export const inOrder=(definitions,order)=>definitions.toSorted((a,b)=>order.get(a.noteId)-order.get(b.noteId))
const inline=(r,order)=>r.type==='noteRef'?'['+order.get(r.noteId)+']':r.text??'\n'

// The visitor never receives a source document, identifiers or resource locators.
const references=['image','attachment','tableRef']
export function display(document){
  const order=numbers(document.blocks)
  function map(value){
    if(Array.isArray(value))return value.map(map)
    if(!value||typeof value!=='object')return value
    if(references.includes(value.type))return {type:'placeholder',label:value.type==='tableRef'?'외부 표':'비공개 첨부'}
    const out={}
    for(const [key,item] of Object.entries(value))if(key!=='id'){
      if(key==='noteId')out.number=order.get(item)
      else out[key]=map(key==='definitions'?inOrder(item,order):item)
    }
    return out
  }
  return map(document.blocks)
}

export function plain(blocks,order=numbers(blocks)){
  return blocks.map(b=>{
    if(b.type==='codeBlock')return b.text
    if(b.definitions)return inOrder(b.definitions,order).map(d=>'['+order.get(d.noteId)+'] '+plain([d],order)).join('\n')
    if(b.content)return b.content.map(r=>inline(r,order)).join('')
    if(b.rows)return b.rows.map(r=>r.cells.toSorted((a,b)=>a.col-b.col).map(c=>plain(c.blocks,order)).join('\t')).join('\n')
    if(b.items)return b.items.map(i=>plain(i.blocks,order)).join('\n')
    if(b.blocks)return plain(b.blocks,order)
    return ''
  }).join('\n')
}

export function searchProjection(document,onReference){
  const lines=[],order=numbers(document.blocks)
  function walk(blocks){
    for(const block of blocks){
      switch(block.type){
        case 'image': case 'attachment': case 'tableRef':
          onReference()
          break
        case 'quote': walk(block.blocks); break
        case 'list': for(const item of block.items)walk(item.blocks); break
        case 'table':
          for(const row of block.rows)for(const cell of document.schemaVersion===2?row.cells.toSorted((a,b)=>a.col-b.col):row.cells)walk(cell.blocks)
          break
        case 'notes': lines.push(plain([block],order)); break
        case 'rule': break
        case 'codeBlock': lines.push(block.text); break
        default: lines.push(block.content.map(r=>inline(r,order)).join(''))
      }
    }
  }
  walk(document.blocks)
  // Escape ASCII punctuation, including raw HTML delimiters and GFM autolinks.
  const text=lines.join('\n').replace(/[!-/:-@[-`{-~]/g,'\\$&')
  return text
}
