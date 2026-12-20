"""V12 local measurements, synthetic cold navigations, fixed warmup and sample counts."""
from math import ceil
from statistics import median
from pathlib import Path
from playwright.sync_api import sync_playwright
from lab import (lab, folder, serve, image_id, V0, M1, R1, sha256, sys, os,
                 subprocess, json)

WARM,COUNT=3,30
BODIES={'M1':M1[3]+M1[4],'S1':('plain paragraph 123\n'*5000)}
assert len(BODIES['S1'])==100000
TABLE='\n'.join('\t'.join(str(10*r+c) for c in range(10)) for r in range(30))

def stats(group,values):
    assert len(values)==COUNT+WARM
    rows=values[WARM:]
    print('SAMPLES',group,json.dumps(values,separators=(',',':')),flush=True)
    for key in rows[0]:
        v=sorted(row[key] for row in rows)
        print('PERF',group,key,*[round(x,3) for x in (median(v),v[ceil(.95*COUNT)-1],max(v))],flush=True)

# The second animation frame is an upper-bound paint proxy, not a compositor timestamp.
COMMON="""async target=>{
  window.paint=async()=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    return performance.now()
  }
  window.until=async predicate=>{
    const end=performance.now()+10000
    while(!predicate()){
      if(performance.now()>end)throw Error('display timeout')
      await new Promise(requestAnimationFrame)
    }
  }
  window.clickText=label=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===label).click()
  window.measureSave=async()=>{
    const start=performance.now()
    clickText('저장')
    await until(()=>document.querySelector('[role=status]')?.textContent==='저장 완료')
    return await paint()-start
  }
  await until(()=>document.querySelector('input.title')?.value===target)
  return await paint()
}"""

def key(page,selector):
    page.evaluate("""selector=>{
      const el=document.querySelector(selector)
      el.focus()
      if(el instanceof HTMLTextAreaElement)el.setSelectionRange(0,0)
      else getSelection().collapse(el.querySelector('h1'),0)
      el.addEventListener('keydown',()=>{window.keyTime=performance.now();window.finished=paint()},{once:true})
    }""",selector)
    page.keyboard.press('x')
    duration=page.evaluate('async()=>await finished-keyTime')
    assert page.locator(selector).evaluate("el=>(el.value??el.textContent).startsWith('x')")
    return duration

def trial(browser,api,body,rich):
    title='V12'
    api.call('create',title=title,parent=None,tags='',body=body)
    context=browser.new_context(viewport={'width':1440,'height':900},device_scale_factor=1)
    context.add_cookies([dict(name=api.cookie.split('=')[0],value=api.cookie.split('=')[1],url=api.origin)])
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda _:errors.append('page'))
    def route(r):
        if r.request.url.startswith(api.origin+'/'):
            r.continue_()
        else:
            errors.append('external')
            r.abort()
    page.route('**/*',route)
    try:
        page.goto(api.origin,wait_until='domcontentloaded')
        result={'display':page.evaluate(COMMON,title)}
        assert page.locator('textarea[aria-label="본문"]').input_value()==body.replace('\r\n','\n')
        if rich:
            result['convert']=page.evaluate("""async()=>{
              const start=performance.now()
              clickText('서식 전환')
              await until(()=>document.querySelector('dialog .formatted'))
              clickText('서식 편집 시작')
              await until(()=>document.querySelector('.ProseMirror'))
              return await paint()-start
            }""")
            result['input']=key(page,'.ProseMirror')
            result['paste']=page.evaluate("""async text=>{
              const data=new DataTransfer()
              data.setData('text/plain',text)
              const start=performance.now()
              document.querySelector('.ProseMirror').dispatchEvent(new ClipboardEvent('paste',
                {bubbles:true,cancelable:true,clipboardData:data}))
              await until(()=>document.querySelectorAll('.ProseMirror td').length===300)
              return await paint()-start
            }""",TABLE)
        else:
            result['input']=key(page,'textarea[aria-label="본문"]')
        result['save']=page.evaluate('measureSave()')
        assert not errors and all(n>0 for n in result.values())
        return result
    finally:
        context.close()

def retained(browser,root,repetitions):
    subprocess.run(['node','hosts/build.mjs',str(root)],check=True)
    page=browser.new_page()
    page.set_default_timeout(15000)
    session=page.context.new_cdp_session(page)
    session.send('HeapProfiler.enable')
    page.add_script_tag(path=str(root/'plain.js'))
    page.evaluate("""data=>{
      const host={async load(key){return {key,rev:1,content:data,readOnly:false}}}
      window.cycle=async n=>{
        for(let i=0;i<n;i++){
          const el=document.createElement('bm-editor')
          el.host=host
          el.documentKey='R1'
          const ready=new Promise((resolve,reject)=>{
            el.addEventListener('bm-ready',resolve,{once:true})
            el.addEventListener('bm-error',reject,{once:true})
          })
          document.body.appendChild(el)
          await ready
          el.remove()
        }
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      }
    }""",R1['content'])
    def memory():
        session.send('HeapProfiler.collectGarbage')
        return session.send('Runtime.getHeapUsage')['usedSize']
    page.evaluate('cycle(1)')
    for i in range(repetitions):
        initial=memory()
        page.evaluate('cycle(100)')
        yield {'retained_bytes':memory()-initial}
    page.close()

def run(image,quick):
    samples=1 if quick else WARM+COUNT
    def report(name,rows):
        if quick:
            print('QUICK',name,rows,flush=True)
        else:
            stats(name,rows)
    with lab() as root,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
        print('Browser',browser.version,'bodies',[(k,len(v),sha256(v.encode()).hexdigest()) for k,v in BODIES.items()])
        for name,body in BODIES.items():
            for label,source in [('v0',V0),('v1',image)]:
                with serve(source,folder(root,label+name)) as api:
                    report(label+'-'+name,[trial(browser,api,body,False) for _ in range(samples)])
        with serve(image,folder(root,'rich')) as api:
            report('rich',[trial(browser,api,'# 제목\n\n본문',True) for _ in range(samples)])
        report('R1-100',list(retained(browser,root,samples)))
        browser.close()
    print('PASS V12 performance',samples,'runs per group')

if __name__=='__main__':
    run(image_id(sys.argv[1]),'--quick' in sys.argv)
