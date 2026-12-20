import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {unified} from 'unified'
import parse from 'remark-parse'
import gfm from 'remark-gfm'
import {createAdapter,render} from './adapter.mjs'

export function Display({blocks}){
  const el=useRef()
  useLayoutEffect(()=>{el.current.replaceChildren(render(blocks))},[blocks])
  return <div className="formatted" ref={el}/>
}
export function Surface({adapter,content,readOnly=false,onChange,onError,onFailure,hidden}){
  const el=useRef(),handlers=useRef()
  handlers.current={onChange,onError}
  const [failed,setFailed]=useState(false)
  useLayoutEffect(()=>{
    const a=createAdapter(el.current,msg=>handlers.current.onError(msg))
    adapter.current=a
    try{
      a.load(content)
      a.subscribe(()=>handlers.current.onChange())
    }catch{
      setFailed(true)
      onFailure?.()
      handlers.current.onError('서식 문서를 열 수 없습니다. 원본을 내려받으세요.')
    }
    return ()=>{a.destroy();adapter.current=null}
  },[])
  useLayoutEffect(()=>adapter.current?.setReadOnly(readOnly),[readOnly])
  return <section hidden={hidden}>
    {failed?<pre>{JSON.stringify(content,null,2)}</pre>:<Tools adapter={adapter} onError={onError} readOnly={readOnly}/>}
    <div className="formatted" ref={el}/>
  </section>
}
function Tools({adapter,onError,readOnly}){
  const dialog=useRef()
  const [options,set]=useState(false)
  if(readOnly)return null
  function command(type,arg){
    if(!adapter.current?.command(type,arg))onError('선택한 위치에서 사용할 수 없습니다. 셀 범위와 서식을 확인하세요.')
  }
  const button=(name,label,action=name)=> <button key={name} title={label} aria-label={label} onClick={()=>command(action)}>{name}</button>
  return <div className="tools format" onMouseDown={e=>{if(e.target.tagName==='BUTTON')e.preventDefault()}}>
    <select aria-label="문단 형식" value="" onChange={e=>{
      const v=e.target.value
      if(v)command(Number(v)?'heading':v,Number(v))
    }}><option value="">문단 형식</option><option value="paragraph">본문</option>
      {[1,2,3,4,5,6].map(n=><option key={n} value={n}>제목 {n}</option>)}<option value="codeBlock">코드</option></select>
    {button('B','굵게','bold')}{button('I','기울임','italic')}{button('U','밑줄','underline')}
    {button('목록','목록','list')}{button('인용','인용','quote')}{button('표','표 삽입','table')}
    {button('↶','실행 취소','undo')}{button('↷','다시 실행','redo')}
    <button aria-expanded={options} onClick={()=>set(!options)}>글자·셀 {options?'−':'＋'}</button>
    {options&&<div className="tools">
      {button('취소선','취소선','strike')}{button('코드','인라인 코드','inlineCode')}
      <select aria-label="정렬" value="" onChange={e=>command('align',e.target.value)}><option value="">정렬</option>
        <option value="start">시작</option><option value="center">가운데</option><option value="end">끝</option></select>
      <button onClick={()=>dialog.current.showModal()}>상세 서식</button>
      {button('오른쪽 병합','오른쪽 병합','right')}{button('아래 병합','아래 병합','down')}{button('분할','분할','split')}
      {button('머리글','머리글','header')}{button('표 복사','표 복사','copy')}
    </div>}
    <dialog ref={dialog} aria-label="상세 서식">
      <form onSubmit={e=>{
        e.preventDefault()
        const f=Object.fromEntries(new FormData(e.target))
        const action=e.nativeEvent.submitter.value
        dialog.current.close()
        command(action,action==='link'?{href:f.href}:action==='textStyle'?{font:f.font,color:f.color,size:+f.size}:
          {width:+f.width,height:+f.height,fill:f.fill,border:f.border,align:f.align,verticalAlign:f.vertical})
      }}>
        <label>글꼴 <select name="font"><option value="sans">고딕</option><option value="serif">명조</option><option value="mono">고정폭</option></select></label>
        <label>크기 <input type="number" name="size" min="8" max="96" defaultValue="16"/></label>
        <label>글자색 <input type="color" name="color" defaultValue="#116b60"/></label><button value="textStyle">글자 적용 / 해제</button>
        <label>링크 <input name="href" placeholder="https://"/></label><button value="link">링크 적용 / 해제</button>
        <hr/>
        <label>열 너비 <input name="width" type="number" min="1" max="16384" defaultValue="140"/></label>
        <label>행 높이 <input name="height" type="number" min="1" max="16384" defaultValue="48"/></label>
        <label>배경 <input name="fill" type="color" defaultValue="#dfeee9"/></label>
        <select name="border" aria-label="테두리"><option>thin</option><option>medium</option><option>thick</option><option>none</option></select>
        <select name="align" aria-label="가로"><option>start</option><option>center</option><option>end</option></select>
        <select name="vertical" aria-label="세로"><option>middle</option><option>top</option><option>bottom</option></select>
        <button value="dimension">셀 적용</button><button type="button" onClick={()=>dialog.current.close()}>닫기</button>
      </form>
    </dialog>
  </div>
}

export function useScreen(root,allowed,composing,notify){
  const [wide,set]=useState(false),[full,sync]=useState(false)
  const trigger=useRef(),origin=useRef(),entered=useRef(null)
  const remember=el=>{
    const top=el.getBoundingClientRect().top
    const anchor=[...el.querySelectorAll('article :is(h1,h2,h3,h4,h5,h6,p),.ProseMirror > *,textarea')].find(n=>n.getBoundingClientRect().bottom>top+80)
    return {el,top:el.scrollTop,anchor,delta:anchor?.getBoundingClientRect().top}
  }
  function leave(){
    const el=root.current
    entered.current=null
    sync(false)
    if(el&&el.getRootNode().fullscreenElement===el)document.exitFullscreen().catch(()=>{})
    set(false)
    requestAnimationFrame(()=>{
      trigger.current?.focus({preventScroll:true})
      if(origin.current){
        const {el,top,anchor,delta}=origin.current
        if(anchor?.isConnected&&anchor.getClientRects().length)el.scrollTop+=anchor.getBoundingClientRect().top-delta
        else el.scrollTop=top
      }
    })
  }
  function reconcile(el){
    if(root.current!==el)return
    if(el.getRootNode().fullscreenElement===el){
      entered.current=el
      sync(true)
    }else if(entered.current===el)leave()
  }
  useLayoutEffect(()=>{
    const el=root.current
    if(!el)return
    function escape(e){
      if(e.key==='Escape'&&wide&&!e.isComposing&&!composing.current&&!el.querySelector('dialog[open]')&&!full)leave()
    }
    function change(){reconcile(el)}
    el.addEventListener('keydown',escape)
    document.addEventListener('fullscreenchange',change)
    return ()=>{el.removeEventListener('keydown',escape);document.removeEventListener('fullscreenchange',change)}
  })
  const controls=<>
    <button ref={trigger} aria-pressed={wide} onClick={()=>{
      if(composing.current)return
      if(wide)return leave()
      const el=root.current.querySelector('main')||root.current
      origin.current=remember(el)
      set(true)
    }}>{wide?'집중 종료':'집중 보기'}</button>
    {wide&&allowed&&!full&&<button onClick={async()=>{
      if(composing.current)return
      const el=root.current
      try{await el.requestFullscreen()}catch{
        if(root.current===el)notify('전체 화면이 거절되어 집중 보기를 유지합니다. Esc로 종료하세요.')
        return
      }
      // Exit can precede both the first fullscreenchange and React's next render.
      if(root.current!==el)return
      entered.current=el
      reconcile(el)
    }}>전체 화면</button>}
  </>
  return {wide,controls}
}

const parser=unified().use(parse).use(gfm)
function markdown(el){
  const items=[]
  const label=n=>n.value??n.alt??n.children?.map(label).join('')??''
  function walk(n){
    if(n.type==='heading'){
      const offset=n.position.start.offset+Number(el.value.charCodeAt(0)===0xfeff)
      items.push({level:n.depth,key:offset,label:label(n),el,offset,line:n.position.start.line,go(){
        el.focus()
        el.setSelectionRange(offset,offset)
        el.scrollTop=el.value.slice(0,offset).split('\n').length*parseFloat(getComputedStyle(el).lineHeight)-40
      }})
    }else n.children?.forEach(walk)
  }
  walk(parser.parse(el.value))
  return items
}
export function Outline({root,title,adapter,field,preview,revision,composing,close,foldState}){
  const [items,set]=useState([]),[folded,setFolded]=useState(foldState?.current??[]),[active,highlight]=useState(null)
  useEffect(()=>{
    if(composing.current)return
    const el=root.current
    const timer=setTimeout(()=>{
      if(!preview&&field?.current)set(markdown(field.current))
      else if(!preview&&adapter?.current)set(adapter.current.headings())
      else set([...el.querySelectorAll('article :is(h1,h2,h3,h4,h5,h6)')].filter(h=>!h.closest("[data-footnotes]")).slice(1).map((h,i)=>({
        level:Number(h.tagName[1]),label:h.textContent,el:h,key:i,go(){h.tabIndex=-1;h.focus({preventScroll:true})}
      })))
    },100)
    return ()=>clearTimeout(timer)
  },[revision,preview])
  useEffect(()=>{
    const el=root.current
    function locate(event){
      const scrolling=event?.target===field?.current&&event?.type==='scroll'
      const firstLine=scrolling?Math.floor(event.target.scrollTop/parseFloat(getComputedStyle(event.target).lineHeight)):0
      const line=el.getBoundingClientRect().top+120
      const last=items.findLast(h=>h.offset===undefined?h.el.getBoundingClientRect().top<=line:
        scrolling?h.line<=firstLine+1:h.offset<=h.el.selectionStart)
      highlight(last?.key??null)
    }
    locate()
    el.addEventListener('scroll',locate,true)
    el.addEventListener('keyup',locate)
    el.addEventListener('pointerup',locate)
    return ()=>{el.removeEventListener('scroll',locate,true);el.removeEventListener('keyup',locate);el.removeEventListener('pointerup',locate)}
  },[items])
  function fold(next){
    if(foldState)foldState.current=next
    setFolded(next)
  }
  const stack=[],rows=[]
  for(const h of items){
    while(stack.at(-1)?.level>=h.level)stack.pop()
    const row={...h,parents:[...stack]}
    if(stack.length)stack.at(-1).branch=true
    rows.push(row)
    stack.push(row)
  }
  const current=rows.find(r=>r.key===active)
  const selected=current?.parents.find(p=>folded.includes(p.key))?.key??active
  return <section className="outline" aria-label="문서 개요"><strong>{title||'제목 없음'}</strong>
    {!rows.length&&<p>제목이 없습니다.</p>}
    {rows.filter(h=>!h.parents.some(p=>folded.includes(p.key))).map(h=>{
      const open=!folded.includes(h.key)
      return <div key={h.key} style={{paddingInlineStart:h.parents.length*12}}>
        {h.branch?<button aria-label={h.label+' 접기 또는 펼치기'} aria-expanded={open} onClick={()=>fold(open?[...folded,h.key]:folded.filter(k=>k!==h.key))}>{open?'⌄':'›'}</button>:<span>·</span>}
        <button aria-current={selected===h.key?'location':undefined} onClick={()=>{
          if(!h.el.isConnected||composing.current)return
          h.go();h.el.scrollIntoView({block:'start'});highlight(h.key);close?.()
        }}><small>H{h.level}</small> {h.label||'빈 제목'}</button>
      </div>
    })}
  </section>
}
