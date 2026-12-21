// Textareas expose LF coordinates even if a saved Markdown document uses CRLF.
export function markdownSelection(field,source){
  const {selectionStart:start,selectionEnd:end}=field
  if(start===end)return null
  if(field.value!==source.replace(/\r\n?/g,'\n'))throw Error()
  let from=start,to=end
  for(const match of source.matchAll(/\r\n/g)){
    if(match.index<from)from++
    if(match.index<to)to++
    else break
  }
  const text=source.slice(from,to)
  if(!text.isWellFormed())throw Error()
  return {text,from,to}
}

export function around(blocks,{from,to}){
  const previous=[],next=[],outline=[]
  for(const {type,start,end,text} of blocks){
    if(!text?.trim()||!(end<=from||start>=to))continue
    if(type==='heading')outline.push({kind:'heading',text})
    else if(type==='paragraph'){
      if(end<=from)previous.push({kind:'paragraph',text})
      else next.push({kind:'paragraph',text})
    }
  }
  return [...outline,...previous.slice(-2),...next.slice(0,2)]
}
