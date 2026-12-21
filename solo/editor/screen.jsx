import React,{useLayoutEffect,useRef,useState} from 'react'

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
      if(e.key==='Escape'&&wide&&!e.isComposing&&!composing.current&&!el.querySelector('dialog[open],:popover-open')&&!full)leave()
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
