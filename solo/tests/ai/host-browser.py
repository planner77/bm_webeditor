"""Chromium coverage of the injected host contract in both SDK builds."""
import json
import os
import subprocess
import tempfile
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


DRIVER = """
window.instances=[]
window.mount=(key, mode)=>{
  const el=document.createElement(window.plain?'bm-editor':'section')
  el.dataset.editor=key
  document.body.append(el)
  const requests=[],offers=[],events=[],pending=[]
  const host={
    async load(key){return {key,rev:2,readOnly:false,content:{kind:'markdown',source:'# '+key}}}
  }
  if(mode!=='absent')host.assist=async input=>{requests.push(input);return '기존 제안'}
  if(!['absent','legacy'].includes(mode))host.services={
    async negotiate(offer,signal){
      offers.push({offer,signal})
      if(mode==='failed')throw Error('synthetic-private-marker')
      return {version:mode==='version'?2:1,capabilities:mode==='incapable'?[]:['assist']}
    },
    assist(input,signal){
      requests.push(input)
      return new Promise((resolve,reject)=>pending.push({signal,resolve,reject}))
    }
  }
  let root,ref={current:el}
  if(window.plain){
    for(const type of ['bm-ready','bm-error','bm-change'])
      el.addEventListener(type,event=>events.push([type,event.detail]))
    el.host=host
    el.documentKey=key
  }else{
    root=createRoot(el)
    root.render(React.createElement(BMEditor,{host,documentKey:key,ref,
      onEvent:(type,detail)=>events.push([type,detail])}))
  }
  instances.push({ref,requests,offers,events,pending,remove(){root?.unmount();el.remove()}})
}
"""


def check(page, path, plain):
    errors, requests = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda request: requests.append(request.url))
    page.set_default_timeout(4000)
    page.set_content('<main></main>')
    page.add_script_tag(path=str(path))
    page.evaluate('plain=>{window.plain=plain}', plain)
    page.evaluate("()=>{" + DRIVER + "}")
    modes = ['scoped', 'scoped', 'version', 'incapable', 'failed', 'legacy', 'absent']
    page.evaluate("modes=>modes.forEach((mode,i)=>mount('doc'+i,mode))", modes)
    editors = [page.locator(f'[data-editor=doc{i}]') for i in range(len(modes))]
    button = lambda i, name: editors[i].get_by_role('button', name=name, exact=True)
    send = lambda i: button(i, 'AI로 본문 보내기')
    cancel = lambda i: button(i, 'AI 요청 취소')
    status = lambda i: editors[i].get_by_role('status')
    for i, editor in enumerate(editors):
        expect(editor.get_by_role('textbox', name='본문')).to_have_value(f'# doc{i}')
        if modes[i] in ['scoped', 'legacy']:
            expect(send(i)).to_be_enabled()
        else:
            expect(send(i)).to_be_disabled()
    expect(status(2)).to_contain_text('SERVICE_VERSION')
    expect(status(4)).to_contain_text('SERVICE')
    offers = page.evaluate('instances.map(i=>i.offers.length)')
    assert offers == [1, 1, 1, 1, 1, 0, 0], offers
    assert page.evaluate('instances[0].offers[0].offer') == {'versions': [1], 'capabilities': ['assist']}
    assert page.evaluate("instances.every(i=>i.requests.length===0)")
    assert 'synthetic-private-marker' not in page.locator('body').inner_text()

    send(0).press('Enter')
    send(1).click()
    for i in [0, 1]:
        expect(send(i)).to_be_disabled()
        expect(cancel(i)).to_be_visible()
    assert page.evaluate('instances.slice(0,2).map(i=>i.requests)') == [
        [{'key': 'doc0', 'rev': 2, 'body': '# doc0'}],
        [{'key': 'doc1', 'rev': 2, 'body': '# doc1'}],
    ]
    cancel(0).press('Enter')
    expect(send(0)).to_be_focused()
    expect(status(0)).to_contain_text('취소')
    expect(cancel(0)).to_have_count(0)
    assert page.evaluate('instances.slice(0,2).map(i=>i.pending[0].signal.aborted)') == [True, False]
    page.evaluate("instances[0].pending[0].resolve('늦은 응답');instances[1].pending[0].resolve('제안만 표시')")
    expect(status(1)).to_have_text('제안만 표시')
    expect(status(0)).to_contain_text('취소')
    expect(editors[1].get_by_role('textbox', name='본문')).to_have_value('# doc1')

    send(0).click()
    assert page.evaluate("instances[0].ref.current.load('replacement')")
    expect(editors[0].get_by_role('textbox', name='본문')).to_have_value('# replacement')
    expect(send(0)).to_be_enabled()
    assert page.evaluate('instances[0].pending[1].signal.aborted')
    assert page.evaluate('instances[0].offers.length') == 2
    send(0).click()
    page.evaluate("instances[0].pending[2].reject(Error('synthetic-private-marker'))")
    expect(status(0)).to_contain_text('SERVICE')
    assert page.evaluate('instances[0].events.at(-1)') == ['bm-error', {'code': 'SERVICE'}]
    send(0).click()
    page.evaluate('instances[0].remove()')
    assert page.evaluate('instances[0].pending[3].signal.aborted')

    if plain:
        for i, key in [(1,'host'),(6,'documentKey')]:
            if i==6:
                page.evaluate("()=>{mount('extra','scoped')}")
                i=7
                editors.append(page.locator('[data-editor=extra]'))
            send(i).click()
            page.evaluate('([i,key])=>{instances[i].ref.current[key]=null}',[i,key])
            expect(send(i)).to_have_count(0)
            assert page.evaluate("i=>instances[i].pending.at(-1).signal.aborted",i)
            page.evaluate("i=>instances[i].pending.at(-1).resolve('stale')",i)
            expect(editors[i]).to_be_empty()
    send(5).click()
    expect(status(5)).to_have_text('기존 제안')
    assert page.evaluate('instances[5].requests') == [{'body': '# doc5'}]
    assert page.evaluate('instances.slice(2,5).every(i=>i.requests.length===0)')
    assert not errors and not requests, (errors, requests)
    print('PASS AI08', 'plain HTML' if plain else 'React',
          'capability negotiation, scoped requests, isolation, keyboard cancel, errors, fallback')


with tempfile.TemporaryDirectory() as temp, sync_playwright() as playwright:
    output = Path(temp)
    subprocess.run(['node', 'hosts/build.mjs', temp], check=True)
    for name in ['react.mjs', 'plain.js']:
        graph = json.loads((output / (name + '.json')).read_text())
        assert not any(key in graph['inputs'] for key in ['hosts/mcp.mjs', 'tools.mjs', 'store.mjs', 'schema.mjs'])
        text = (output / name).read_text()
        assert not any(marker in text for marker in ['Grant unavailable', 'bm-webeditor/documents',
            'synthetic-private-marker', 'LLM_KEY', 'node:sqlite'])
    driver = output / 'react-driver.js'
    subprocess.run(['node_modules/@esbuild/linux-x64/bin/esbuild', '--bundle', '--minify', '--tsconfig-raw={}',
        '--outfile=' + str(driver)], env={**os.environ, 'NODE_PATH': str(Path.cwd() / 'node_modules')},
        input=f"import {{BMEditor}} from {json.dumps(str(output / 'react.mjs'))};"
        "import React from 'react';import {createRoot} from 'react-dom/client';"
        "Object.assign(window,{BMEditor,React,createRoot})", text=True, check=True)
    browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM'),
                                          headless=True, args=['--disable-gpu'])
    check(browser.new_page(), driver, False)
    check(browser.new_page(), output / 'plain.js', True)
    browser.close()
