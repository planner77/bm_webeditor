import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {unified} from 'unified'
import parse from 'remark-parse'
import gfm from 'remark-gfm'
import {editing,tableActions} from './commands.mjs'
import {createAdapter,render} from './adapter.mjs'

export function Display({blocks,owner}){
  const el=useRef()
  useLayoutEffect(()=>{el.current.replaceChildren(render(blocks,owner))},[blocks,owner])
  return <div className="formatted" ref={el}/>
}
export function Surface({adapter,content,readOnly=false,onChange,onError,onFailure,hidden,images,allowV2=true}){
  const el=useRef(),handlers=useRef()
  handlers.current={onChange,onError,images}
  const [status,tableContext]=useState({})
  const [menu,openMenu]=useState(null)
  useLayoutEffect(()=>{if(hidden||readOnly||menu?.state&&!adapter.current?.isCurrent(menu.state))openMenu(null)},[hidden,readOnly,status])
  const [failed,setFailed]=useState(false)
  useLayoutEffect(()=>{
    const a=createAdapter(el.current,msg=>handlers.current.onError(msg),tableContext,images&&{
      insert:file=>handlers.current.images.insert(file),edit:m=>handlers.current.images.edit(m)
    },openMenu,allowV2)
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
    {failed?<pre>{JSON.stringify(content,null,2)}</pre>:<Tools images={images} status={status} menu={menu} openMenu={openMenu} adapter={adapter} onError={onError} readOnly={readOnly}/>}
    <div className="formatted" ref={el}/>
  </section>
}
function CommandMenu({menu,openMenu,status,adapter,execute}){
  const el=useRef()
  useLayoutEffect(()=>{
    const node=el.current,root=node.getRootNode()
    node.showPopover()
    node.style.left=Math.max(8,Math.min(menu.x,innerWidth-node.offsetWidth-8))+'px'
    node.style.top=Math.max(8,Math.min(menu.y,innerHeight-node.offsetHeight-8))+'px'
    node.querySelector('button:enabled')?.focus({preventScroll:true})
    function dismiss(e){
      if(e.type==='scroll'&&node.contains(e.target))return
      openMenu(null)
    }
    function outside(e){if(!e.composedPath().includes(node))dismiss(e)}
    document.addEventListener('pointerdown',outside,true)
    document.addEventListener('focusin',outside,true)
    root.addEventListener('scroll',dismiss,true)
    window.addEventListener('resize',dismiss)
    return ()=>{
      document.removeEventListener('pointerdown',outside,true)
      document.removeEventListener('focusin',outside,true)
      root.removeEventListener('scroll',dismiss,true)
      window.removeEventListener('resize',dismiss)
    }
  },[menu])
  const actions=menu.table?tableActions:[...editing,...(status.inTable?tableActions:[['table','표 삽입']])]
  return <div ref={el} popover="manual" className="flyout commands" role="menu" aria-label="편집 명령"
    onToggle={e=>{if(!e.currentTarget.matches(':popover-open'))openMenu(null)}}
    onKeyDown={e=>{
      const items=[...el.current.querySelectorAll('button:enabled')]
      const i=items.indexOf(e.target)
      if(['Escape','Tab'].includes(e.key)){
        e.preventDefault()
        openMenu(null)
        adapter.current.focus()
      }else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
        e.preventDefault()
        const delta={ArrowUp:-2,ArrowDown:2,ArrowLeft:-1,ArrowRight:1}
        items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+delta[e.key]+items.length)%items.length]?.focus()
      }
    }}>
    {actions.map(([name,label,key])=>{
      const checked=status.pressed?.[name]
      const disabled=!status.enabled?.has(name)
      return <button key={label} role={checked===undefined?'menuitem':'menuitemcheckbox'} aria-checked={checked}
        aria-label={label} tabIndex={-1} disabled={disabled} title={disabled?'현재 선택 또는 표 범위에서 사용할 수 없습니다':key||label}
        onClick={()=>{
          openMenu(null)
          if(!menu.state||adapter.current.isCurrent(menu.state))execute(name)
        }}>{label}{key&&<small>{key}</small>}</button>
    })}
  </div>
}
function Tools({adapter,onError,readOnly,status,menu,openMenu,images}){
  const {inTable}=status
  const picker=useRef()
  const dialog=useRef(),popup=useRef(),trigger=useRef(),id=React.useId()
  useLayoutEffect(()=>{
    const menu=popup.current
    if(!menu)return
    function place(){
      if(!menu.matches(':popover-open'))return
      const r=trigger.current.getBoundingClientRect()
      const top=r.top>=menu.offsetHeight+14?r.top-menu.offsetHeight-6:Math.min(r.bottom+6,innerHeight-8-menu.offsetHeight)
      menu.style.top=Math.max(8,top)+'px'
      menu.style.left=Math.max(8,Math.min(innerWidth-8,r.right)-menu.offsetWidth)+'px'
    }
    function hide(e){if(!menu.contains(e.target)&&menu.matches(':popover-open'))menu.hidePopover()}
    menu.addEventListener('toggle',place)
    window.addEventListener('resize',place)
    const root=menu.getRootNode()
    root.addEventListener('scroll',hide,true)
    return ()=>{
      menu.removeEventListener('toggle',place)
      window.removeEventListener('resize',place)
      root.removeEventListener('scroll',hide,true)
    }
  },[readOnly])
  const [options,set]=useState(false)
  if(readOnly)return null
  function command(type,arg){
    if(type==='details'){dialog.current.showModal();return}
    if(!adapter.current?.command(type,arg))onError('선택한 위치에서 사용할 수 없습니다. 셀 범위와 서식을 확인하세요.')
  }
  const button=(name,label,action=name)=> <button key={name} title={label} aria-label={label} aria-pressed={status.pressed?.[action]} disabled={status.enabled&&!status.enabled.has(action)&&!['list','quote'].includes(action)} onClick={()=>command(action)}>{name}</button>
  return <div className="tools format" onMouseDown={e=>{if(e.target.tagName==='BUTTON')e.preventDefault()}}>
    <select aria-label="문단 형식" value="" onChange={e=>{
      const v=e.target.value
      if(v)command(Number(v)?'heading':v,Number(v))
    }}><option value="">문단 형식</option><option value="paragraph">본문</option>
      {[1,2,3,4,5,6].map(n=><option key={n} value={n}>제목 {n}</option>)}<option value="codeBlock">코드</option></select>
    {button('B','굵게','bold')}{button('I','기울임','italic')}{button('U','밑줄','underline')}
    {button('목록','목록','list')}{button('인용','인용','quote')}{button('표','표 삽입','table')}
    {inTable&&<button aria-haspopup="menu" aria-expanded={!!menu?.table} onClick={e=>{
      const r=e.currentTarget.getBoundingClientRect()
      openMenu({x:r.left,y:r.bottom+4,table:true,state:adapter.current.basis()})
    }}>표 도구 ▾</button>}
    {menu&&<CommandMenu {...{menu,openMenu,status,adapter}} execute={command}/>}
    {status.enabled?.has('insertNote')&&button('미주','미주 삽입','insertNote')}
    {status.enabled?.has('goNote')&&button(status.inNote?'본문으로':'미주로','미주 왕복','goNote')}
    {status.enabled?.has('deleteNote')&&button('미주 삭제','미주 삭제','deleteNote')}
    {images&&<><button onClick={()=>picker.current.click()}>이미지</button>
      <input hidden ref={picker} type="file" aria-label="이미지 파일" accept="image/png,image/jpeg,image/webp"
        onChange={e=>{const file=e.target.files[0];e.target.value='';if(file)images.insert(file)}}/></>}
    {inTable&&button('표 위 문단','표 위 문단','aboveTable')}
    {inTable&&button('표 아래 문단','표 아래 문단','belowTable')}
    {button('↶','실행 취소','undo')}{button('↷','다시 실행','redo')}
    <button ref={trigger} aria-expanded={options} popoverTarget={id}>글자·셀 {options?'−':'＋'}</button>
    <div className="tools flyout" popover="auto" id={id} ref={popup} onToggle={e=>set(e.currentTarget.matches(':popover-open'))}>
      {button('위 첨자','위 첨자','superscript')}{button('아래 첨자','아래 첨자','subscript')}
      {button('취소선','취소선','strike')}{button('코드','인라인 코드','inlineCode')}
      <select aria-label="정렬" value="" onChange={e=>command('align',e.target.value)}><option value="">정렬</option>
        <option value="start">시작</option><option value="center">가운데</option><option value="end">끝</option></select>
      <button onClick={()=>{popup.current.hidePopover();dialog.current.showModal()}}>상세 서식</button>
      {button('오른쪽 병합','오른쪽 병합','right')}{button('아래 병합','아래 병합','down')}{button('분할','분할','split')}
      {button('머리글','머리글','header')}{button('표 복사','표 복사','copy')}
    </div>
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

export {useScreen} from './screen.jsx'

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
