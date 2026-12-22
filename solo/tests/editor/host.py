"""Bundle each host independently into a temporary directory, without a web server."""
import json,os,subprocess,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ime=os.getenv('BM_IME')=='1'
root=Path.cwd()
fixture=json.loads(Path('tests/model/r1.json').read_text())
instrument="""
window.tracked=new Set()
const timers=new Map()
const start=window.setTimeout.bind(window),stop=window.clearTimeout.bind(window)
window.setTimeout=(fn,n,...args)=>{
  const id=start(()=>{tracked.delete(id);fn(...args)},n);tracked.add(id);return id
}
window.clearTimeout=id=>{tracked.delete(id);stop(id)}
const target=EventTarget.prototype,add=target.addEventListener,remove=target.removeEventListener
window.active=new Set()
target.addEventListener=function(name,fn,...args){
 if((this===window||this===document)&&['fullscreenchange','selectionchange','keydown','scroll'].includes(name))active.add(fn)
 return add.call(this,name,fn,...args)
}
target.removeEventListener=function(name,fn,...args){active.delete(fn);return remove.call(this,name,fn,...args)}
"""
driver="""
window.all=[]
window.make=(i)=>{
 const el=document.createElement(PLAIN?'bm-editor':'section')
 document.body.appendChild(el)
 const calls=[],events=[],ref={current:null}
 const host={
   async load(key,signal){
     if(key==='slow')await new Promise(r=>setTimeout(r,80))
     return {key,rev:1,readOnly:key==='locked',content:fixture.content,assets:fixture.assets}
   },
   async save(change){calls.push(change);if(change.key==='conflict')throw {status:409};return {rev:2}},
   async resolveAsset(){calls.push('asset');throw Error('SECRET')},
   async assist({body}){calls.push(body);return 'ok'}
 }
 const emit=(type,data)=>events.push([type,data])
 let instance
 function paint(h){
   if(PLAIN){el.host=h;el.documentKey='doc'+i}
   else instance.render(React.createElement(BMEditor,{ref,host:h,documentKey:'doc'+i,onEvent:emit}))
 }
 if(PLAIN){
   for(const type of ['ready','change','saved','conflict','error'])el.addEventListener('bm-'+type,e=>emit(e.type,e.detail))
   ref.current=el
 }else instance=createRoot(el)
 paint(host)
 const item={el,ref,events,calls,host,paint,remove(){if(!PLAIN)instance.unmount();el.remove()}}
 all[i]=item
 return item
}
window.connect=async i=>{
 const item=make(i)
 for(let j=0;j<100&&!item.events.length;j++)await new Promise(r=>setTimeout(r,5))
 if(item.events.length!==1||item.events[0][0]!=='bm-ready')throw Error('ready')
 return true
}
"""
def check(page,kind,path):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda req:errors.append('network'))
    page.set_default_timeout(4000)
    page.set_content('<style>button,table,td{display:none!important}</style>')
    page.evaluate(instrument)
    page.evaluate('x=>{window.fixture=x}',fixture)
    page.add_script_tag(path=str(path))
    page.evaluate('()=>{'+driver.replace('PLAIN','true' if kind=='plain' else 'false')+'}')
    page.evaluate('connect(0)')
    page.wait_for_timeout(100)
    baseline=page.evaluate('active.size')
    if ime:
        page.bring_to_front()
        page.locator('th p').click()
        page.keyboard.press('End')
        page.evaluate('''()=>{window.commits=0;document.addEventListener('compositionend',()=>commits++)}''')
        def keys(*args):
            subprocess.run(['xdotool','key','--delay','125',*args],check=True)
        keys('Hangul','g','k','s','r','m','f','space')
        expect(page.locator('th p')).to_contain_text('한글')
        assert page.evaluate('commits')>=2
        keys('ctrl+z')
        expect(page.locator('th p')).not_to_contain_text('한글')
        keys('ctrl+y')
        expect(page.locator('th p')).to_contain_text('한글')
        keys('Hangul')
        print('PASS V11 real IBus composition in cell',kind)
        return
    for i in range(1,5):page.evaluate(f'connect({i})')
    expect(page.locator('.ProseMirror')).to_have_count(5)
    assert page.evaluate('all[0].ref.current.getSnapshot()')==fixture['content']
    assert not page.locator('iframe').count()
    editor=page.locator('.ProseMirror').first
    expect(editor.locator('table')).to_be_visible()
    editor.locator('th p').click()
    page.keyboard.press('End')
    page.keyboard.press('Shift+F10')
    menu=page.get_by_role('menu')
    expect(menu).to_have_count(1)
    expect(menu.get_by_role('menuitem',name='행 삽입').first).to_be_visible()
    page.keyboard.press('Escape')
    expect(editor).to_be_focused()
    page.keyboard.press('Shift+F10')
    expect(menu).to_be_visible()
    page.locator('.ProseMirror').last.locator('th p').click()
    expect(menu).to_have_count(0)
    editor.locator('th p').click()
    page.keyboard.press('Shift+F10')
    expect(menu).to_be_visible()
    page.locator('.ProseMirror').last.focus()
    expect(menu).to_have_count(0)
    editor.locator('th p').click()
    page.keyboard.press('End')
    page.keyboard.insert_text('edited')
    assert not page.evaluate("all[0].ref.current.load('other')")
    assert page.evaluate('all[0].ref.current.requestSave()')
    assert page.evaluate("all.slice(1).every(a=>a.calls.length===0&&a.events.length===1)")
    result=page.evaluate('({events:all[0].events,content:all[0].calls[0].content})')
    assert [a[0] for a in result['events']]==['bm-ready','bm-change','bm-error','bm-saved'],result['events']
    assert result['events'][1][1]==dict(seq=1,dirty=True)
    assert result['events'][2][1]==dict(code='DIRTY')
    assert result['content']['document']['blocks'][2]['rows'][0]['cells'][0]['blocks'][0]['content'][0]['text']=='=1+1edited'
    assert page.evaluate("all[0].ref.current.load('locked')")
    expect(editor).to_have_attribute('contenteditable','false')
    assert not page.evaluate("all[0].ref.current.requestSave()")
    assert page.evaluate("all[0].ref.current.load('conflict')")
    expect(editor).to_have_attribute('contenteditable','true')
    page.get_by_text('집중 보기',exact=True).first.click()
    assert not page.get_by_text('전체 화면',exact=True).count()
    page.get_by_text('개요',exact=True).first.click()
    expect(page.locator('.outline')).to_contain_text('항목')
    page.get_by_text('글자·셀 ＋',exact=True).first.click()
    page.get_by_text('상세 서식',exact=True).first.click()
    expect(page.locator('dialog[open]')).to_be_visible()
    page.keyboard.press('Escape')
    expect(page.locator('dialog[open]')).to_have_count(0)
    page.keyboard.press('Escape')
    expect(page.get_by_text('집중 보기',exact=True).first).to_be_focused()
    page.get_by_text('첨부 확인',exact=True).first.click()
    page.wait_for_function("all[0].calls.at(-1)==='asset'")
    editor.locator('th p').click()
    page.keyboard.insert_text('conflict')
    assert not page.evaluate("all[0].ref.current.requestSave()")
    assert page.evaluate("all[0].events.at(-1)[0]")=='bm-conflict'
    page.evaluate("""()=>{window.cross=[];all[0].paint({load:()=>cross.push(1),save:()=>cross.push(2),assist:()=>cross.push(3)})}""")
    page.wait_for_timeout(100)
    assert not page.evaluate('all[0].ref.current.requestSave()')
    assert page.evaluate("cross.length===0&&!JSON.stringify(all[0].events).includes('SECRET')")
    # The last independent instance can leave its table without modifying its peers.
    other=page.locator('.ProseMirror').last
    other.locator('th p').click()
    page.get_by_role('button',name='표 아래 문단',exact=True).last.click()
    page.keyboard.insert_text('below-host')
    expect(other.locator('table + *').first).to_contain_text('below-host')
    expect(editor).not_to_contain_text('below-host')
    # Only the latest load may publish a ready event.
    assert page.evaluate('''async()=>{
        const api=all[1].ref.current
        const results=await Promise.all([api.load('slow'),api.load('locked')])
        return !results[0]&&results[1]&&all[1].events.length===2
    }''')
    notes=json.loads(Path('tests/model/notes.json').read_text())
    page.evaluate('x=>{window.fixture=x}',notes)
    assert not page.evaluate("all[2].ref.current.load('notes')")
    assert page.evaluate("all[2].events.at(-1)[1].code")=='DOCUMENT_VERSION'
    page.evaluate("all[2].host.documentVersions=[1,2]")
    assert page.evaluate("all[2].ref.current.load('notes')")
    expect(page.locator('.note-ref')).to_have_count(2)
    page.get_by_role('button',name='미주 2 보기',exact=True).click()
    page.keyboard.press('End')
    page.keyboard.insert_text(' extra')
    assert page.evaluate('all[2].ref.current.requestSave()')
    assert page.evaluate('all[2].calls[0].content.document.blocks.at(-1).definitions[1].content[0].text').endswith(' extra')
    page.evaluate('x=>{window.fixture=x}',fixture)
    page.evaluate('all.forEach(item=>item.remove())')
    page.wait_for_timeout(200)
    before=page.evaluate('[active.size,tracked.size]')
    assert before[0]<baseline and before[1]==0,(baseline,before)
    page.evaluate("""async()=>{for(let i=0;i<100;i++){await connect(0);all[0].remove()}}""")
    page.wait_for_timeout(250)
    assert before==page.evaluate('[active.size,tracked.size]') and not errors,(errors,before)
    print('PASS V11',kind,'5 simultaneous, 100 cycles, events, isolation, service rejection, focus and cleanup',before)
    return result

with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    subprocess.run(['node','hosts/build.mjs',tmp],check=True)
    def bundle(source,name):
        path=Path(tmp)/name
        subprocess.run(['node_modules/@esbuild/linux-x64/bin/esbuild','--bundle','--minify','--tsconfig-raw={}',
          '--outfile='+str(path)],env=dict(os.environ,NODE_PATH=str(root/'node_modules')),input=source,text=True,check=True)
        return path
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),headless=not ime,args=['--disable-gpu','--ozone-platform=x11','--gtk-version=3'] if ime else ['--disable-gpu'])
    p=browser.new_page()
    p.add_script_tag(path=str(bundle("import {contract,noteContract} from './tests/editor/contract.mjs';window.contract=()=>{noteContract();contract()}",'contract.js')))
    p.evaluate('contract()')
    p.wait_for_timeout(150)
    assert p.evaluate("adapter.command('heading',3)")
    blocks=p.evaluate('adapter.snapshot().document.blocks')
    assert [(b['type'],b['id'],b['align']) for b in blocks]==[('heading','a','end'),('heading','b2','start')],blocks
    assert p.evaluate("adapter.command('undo')")
    p.evaluate('adapter.destroy()')
    print('PASS V06 fake + DOC-A R1, ADR, unknown, readonly, coordinates, multi-block IDs, undo and cleanup')
    react=bundle("import {BMEditor} from '"+tmp+"/react.mjs';import React from 'react';import {createRoot} from 'react-dom/client';Object.assign(window,{BMEditor,React,createRoot})",'app.js')
    assert check(browser.new_page(),'react',react)==check(browser.new_page(),'plain',Path(tmp)/'plain.js')
    browser.close()
