function check(ok){if(!ok)throw Error('JSON')}
export function decode(bytes){
    const text=new TextDecoder('utf8',{fatal:true,ignoreBOM:true}).decode(bytes)
    const stack=[]
    for(let i=0;i<text.length;i++){
      const c=text[i]
      if(c==='{'||c==='['){
        check(stack.length<80)
        stack.push(c==='{'?new Set():null)
      }else if(c==='}'||c===']')stack.pop()
      else if(c==='"'){
        const start=i
        while(++i<text.length && text[i]!=='"')if(text[i]==='\\')i++
        const value=JSON.parse(text.slice(start,i+1))
        check(value.isWellFormed()&&!value.includes('\0')&&value.length<=3200000)
        let j=i+1
        while(' \r\n\t'.includes(text[j]))j++
        if(text[j]===':'){
          const keys=stack.at(-1)
          check(keys && !keys.has(value))
          keys.add(value)
        }
      }
    }
    return JSON.parse(text)
}
