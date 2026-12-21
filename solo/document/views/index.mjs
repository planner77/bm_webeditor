// The visitor never receives a source document, identifiers or resource locators.
const references=['image','attachment','tableRef']
export function display(document){
  function map(value){
    if(Array.isArray(value))return value.map(map)
    if(!value||typeof value!=='object')return value
    if(references.includes(value.type))return {type:'placeholder',label:value.type==='tableRef'?'외부 표':'비공개 첨부'}
    const out={}
    for(const [key,item] of Object.entries(value))if(key!=='id')out[key]=map(item)
    return out
  }
  return map(document.blocks)
}

export function plain(blocks){
  return blocks.map(b=>{
    if(b.type==='codeBlock')return b.text
    if(b.content)return b.content.map(r=>r.text??'\n').join('')
    if(b.rows)return b.rows.map(r=>r.cells.toSorted((a,b)=>a.col-b.col).map(c=>plain(c.blocks)).join('\t')).join('\n')
    if(b.items)return b.items.map(i=>plain(i.blocks)).join('\n')
    if(b.blocks)return plain(b.blocks)
    return ''
  }).join('\n')
}

export function searchProjection(document,onReference){
  const lines=[]
  function walk(blocks){
    for(const block of blocks){
      switch(block.type){
        case 'image': case 'attachment': case 'tableRef':
          onReference()
          break
        case 'quote': walk(block.blocks); break
        case 'list': for(const item of block.items)walk(item.blocks); break
        case 'table':
          for(const row of block.rows)for(const cell of row.cells)walk(cell.blocks)
          break
        case 'rule': break
        case 'codeBlock': lines.push(block.text); break
        default: lines.push(block.content.map(r=>r.type==='text'?r.text:'\n').join(''))
      }
    }
  }
  walk(document.blocks)
  // Escape ASCII punctuation, including raw HTML delimiters and GFM autolinks.
  const text=lines.join('\n').replace(/[!-/:-@[-`{-~]/g,'\\$&')
  return text
}
