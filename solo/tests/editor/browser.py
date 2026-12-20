"""Disposable Solo service only. Run with BM_IME=1 in a private X11 + ibus-hangul session."""
import json, os, secrets, subprocess, tempfile, time, threading, urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

here = Path(__file__).resolve().parent
r1 = json.loads((here.parent/'model/r1.json').read_text())
m2 = json.loads((here.parent/'model/m2.json').read_text())
ime = os.getenv('BM_IME') == '1'
widths = [390,768,1024,1440,1920]

class Mock(BaseHTTPRequestHandler):
    requests = []
    def do_POST(self):
        source = json.loads(self.rfile.read(int(self.headers['content-length'])))
        self.requests.append(json.loads(source['messages'][1]['content']))
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b'{"choices":[{"message":{"content":"<img src=https://invalid.example>suggestion"}}]}')
    def log_message(self,*args):
        pass

def run(browser,url,password):
    errors = []
    def tab():
        page=browser.new_page()
        page.set_default_timeout(4500)
        page.on('pageerror',lambda e: errors.append(str(e)))
        def route(r):
            if r.request.url.startswith(url+'/'):
                r.continue_()
            else:
                errors.append('external')
                r.abort()
        page.route('**/*',route)
        return page
    p=tab()
    def api(op,**data):
        response=p.request.post(url+'/api',headers={'Origin':url},data=dict(protocolVersion=2,op=op,**data))
        assert response.ok,(op,response.status)
        return response.json()
    api('login',password=password)
    p.goto(url)
    def button(name):
        return p.get_by_role('button',name=name,exact=True)
    def click(name):
        button(name).click()
    def label(name):
        return p.get_by_label(name,exact=True)
    label('제목').fill('문서')
    label('본문').fill('# 하나\n\n본문')
    click('저장')
    expect(p.get_by_text('저장 완료',exact=True)).to_be_visible()
    click('서식 전환')
    click('취소')
    assert api('get',id=1)['rev']==1
    click('서식 전환')
    click('서식 편집 시작')
    editor=p.locator('.ProseMirror')
    expect(editor).to_be_visible()
    editor.locator('p').click()
    p.keyboard.press('End')
    if ime:
        p.evaluate("""window.events=[];for(const n of ['compositionstart','compositionend'])
          document.addEventListener(n,e=>events.push(n))""")
        def keys(*args):
            subprocess.run(['xdotool','key','--delay','110',*args],check=True)
        keys('Hangul','g','k','s')
        p.wait_for_timeout(100)
        assert p.evaluate("events.at(-1)")== 'compositionstart'
        p.evaluate("""document.querySelector('.ProseMirror').dispatchEvent(
           new KeyboardEvent('keydown',{key:'s',ctrlKey:true,isComposing:true,bubbles:true}))""")
        p.evaluate("""[...document.querySelectorAll('button')].find(b=>b.textContent==='집중 보기').click()""")
        assert not p.locator('.wide').count()
        keys('r','m','f','space')
        expect(editor).to_contain_text('본문한글')
        assert p.evaluate("events.filter(n=>n==='compositionend').length")>=2
        assert api('get',id=1)['rev']==1
        keys('ctrl+z')
        expect(editor).not_to_contain_text('한글')
        keys('ctrl+y')
        expect(editor).to_contain_text('한글')
        keys('ctrl+s')
        expect(p.get_by_text('저장 완료',exact=True)).to_be_visible()
        assert api('get',id=1)['rev']==2 and not errors,errors
        print('PASS V07/V13 IBus Hangul, X11 composition, undo redo, Ctrl+S, guarded transition')
        return
    p.keyboard.insert_text(' · Tiếng Việt 🙂')
    p.keyboard.press('Control+z')
    expect(editor).not_to_contain_text('Việt')
    p.keyboard.press('Control+y')
    expect(editor).to_contain_text('Việt')
    click('미리보기')
    expect(p.locator('article')).to_contain_text('Việt')
    click('작성')
    p.keyboard.press('Control+s')
    expect(p.get_by_text('저장 완료',exact=True)).to_be_visible()
    assert api('get',id=1)['rev']==2
    assert api('version',id=1,version=1)['content']['source']=='# 하나\n\n본문'
    editor.locator('p').click()
    p.keyboard.press('End')
    p.keyboard.insert_text('session-draft')
    p.context.clear_cookies()
    p.keyboard.press('Control+s')
    label('소유자 비밀번호').fill(password)
    click('로그인')
    expect(editor).to_be_visible()
    expect(editor).to_contain_text('session-draft')
    editor.press('Control+z')
    expect(editor).not_to_contain_text('session-draft')
    editor.press('Control+y')
    p.context.set_offline(True)
    editor.press('Control+s')
    expect(p.get_by_role('alert')).to_contain_text('fetch')
    expect(editor).to_contain_text('session-draft')
    p.context.set_offline(False)
    expect(p.get_by_text('초안 보존됨',exact=True)).to_be_visible(timeout=6500)
    assert api('get',id=1)['rev']==2
    p.close(run_before_unload=False)
    p=tab()
    api('login',password=password)
    p.goto(url)
    click('더보기')
    click('초안 복구')
    click('복구')
    editor=p.locator('.ProseMirror')
    expect(editor).to_contain_text('session-draft')
    click('저장')
    expect(p.get_by_text('저장 완료',exact=True)).to_be_visible()
    assert api('drafts')==[]
    print('PASS V07/V08 explicit conversion, cancel, preview, auth, offline, forced close and recovery')
    # Real second client and a delayed acknowledgement must not erase a newer draft.
    other=tab()
    other.request.post(url+'/api',headers={'Origin':url},data=dict(op='login',password=password))
    other.goto(url)
    remote=other.locator('.ProseMirror')
    remote.locator('p').click()
    other.keyboard.insert_text('TAB-B')
    editor.locator('p').click()
    p.keyboard.insert_text('TAB-A')
    expect(p.get_by_text('초안 보존됨',exact=True)).to_be_visible()
    expect(other.get_by_text('초안 보존됨',exact=True)).to_be_visible()
    assert len(api('drafts'))==2
    click('저장')
    expect(p.get_by_text('저장 완료',exact=True)).to_be_visible()
    other.keyboard.press('Control+s')
    expect(other.get_by_role('alert')).to_contain_text('다른 창')
    assert len(api('drafts'))==1
    other.get_by_role('button',name='더보기',exact=True).click()
    other.get_by_text('별도 문서로 열기',exact=True).click()
    expect(remote).to_contain_text('TAB-B')
    other.close()
    click('더보기')
    click('초안 복구')
    p.once('dialog',lambda d:d.accept())
    click('폐기')
    expect(p.get_by_text('보존된 초안이 없습니다.')).to_be_visible()
    click('닫기')
    assert not api('drafts')
    print('PASS V08 two browser clients, conflict, separate document and discard')
    click('더보기')
    p.locator('input[type=file]').set_input_files(dict(name='r1.bmdoc.json',mimeType='application/json',
        buffer=json.dumps(r1).encode()))
    expect(editor.locator('th')).to_contain_text('=1+1')
    click('저장')
    expect(p.get_by_text('저장 완료',exact=True)).to_be_visible()
    saved=api('get',id=2)
    assert saved['content']==r1['content'] and saved['assets']==r1['assets'] and saved['rev']==1
    click('더보기')
    with p.expect_download() as dl:
        click('서식 보존 .bmdoc.json 내보내기')
    assert json.loads(dl.value.path().read_bytes())==r1
    click('닫기')
    for path,schema in [(False,False),(True,False),(False,True),(True,True)]:
        click('✦ AI')
        for enabled,name in [(path,'문서 경로·제목·태그'),(schema,'사이트 구조·문서 스키마 설명')]:
            expect(label(name)).not_to_be_checked()
            if enabled:label(name).check()
        click('제안 요청')
        expect(button('본문 끝에 추가')).to_be_visible()
        value=Mock.requests[-1]
        assert ('document' in value)==path and ('structure' in value)==schema
        assert '항목' in value['body'] and 'assetId' not in str(value) and 'session-draft' not in str(value)
        assert not p.locator('dialog img').count()
        p.keyboard.press('Escape')
    click('공유')
    click('링크 발급')
    public=label('공유 주소').input_value()
    click('닫기')
    guest=tab()
    guest.goto(public)
    expect(guest.locator('article th')).to_contain_text('=1+1')
    assert guest.locator('article th').get_attribute('rowspan')=='2'
    assert not guest.locator('input,[contenteditable],img').count()
    assert '설비' not in guest.content() and 'snapshotId' not in guest.content()
    guest.get_by_text('개요',exact=True).click()
    expect(guest.locator('.outline')).to_contain_text('항목')
    for width in widths:
        for page in [guest,p]:
            page.set_viewport_size({'width':width,'height':850})
            if page==p and width==390:click('문서함 접기')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
            page.get_by_text('집중 보기',exact=True).click()
            expect(page.locator('.wide')).to_be_visible()
            page.keyboard.press('Escape')
            expect(page.locator('.wide')).to_have_count(0)
        for name in ['저장','✦ AI','표 삽입','더보기']:
            expect(button(name)).to_be_visible()
        if os.getenv('BM_SHOTS'):p.screenshot(path=os.path.join(os.environ['BM_SHOTS'],'rich-'+str(width)+'.png'))
    click('집중 보기')
    click('더보기')
    p.keyboard.press('Escape')
    expect(p.locator('.wide')).to_be_visible()
    click('전체 화면')
    p.wait_for_function('!!document.fullscreenElement')
    p.evaluate('document.exitFullscreen()')
    expect(p.locator('.wide')).to_have_count(0)
    p.evaluate("()=>{HTMLElement.prototype.requestFullscreen=()=>Promise.reject(Error())}")
    click('집중 보기')
    click('전체 화면')
    expect(p.get_by_role('alert')).to_contain_text('거절')
    click('집중 종료')
    print('PASS V09/V13 R1 file, AI 4, pinned guest, widths, modal Esc, fullscreen exit and denial')
    editor.locator('th p').click()
    click('글자·셀 ＋')
    click('분할')
    expect(editor.locator('th,td')).to_have_count(4)
    click('오른쪽 병합')
    click('아래 병합')
    expect(editor.locator('th,td')).to_have_count(1)
    editor.locator('h6').click()
    p.keyboard.press('End')
    def paste(html,text):
        editor.evaluate("""(el,[html,text])=>{const data=new DataTransfer()
          data.setData('text/html',html);data.setData('text/plain',text)
          el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}))}""",[html,text])
    paste('<table><tr><td rowspan="2" style="background-color:#aabbcc">=SUM(1)<img src="https://invalid.example/x"></td><td>2</td></tr><tr><td>3</td></tr></table>','')
    expect(editor.locator('table')).to_have_count(2)
    editor.locator('h6').first.click()
    paste('','a\tb\nc\td')
    expect(editor.locator('table')).to_have_count(3)
    click('저장')
    expect(p.get_by_text('저장 완료',exact=True)).to_be_visible()
    tables=[b for b in api('get',id=2)['content']['document']['blocks'] if b['type']=='table']
    assert len(tables)==3 and any(t['rows'][0]['cells'][0].get('fill')=='#aabbcc' for t in tables)
    guest.reload()
    expect(guest.locator('article table')).to_have_count(1)
    print('PASS V10 split, merge, inert HTML and TSV, saved structure and fixed guest')
    click('문서함 열기')
    click('＋ 새 문서')
    label('제목').fill('M2')
    label('본문').fill(m2['content']['source'])
    click('문서 개요')
    outline=p.locator('.outline')
    expect(outline.locator('small')).to_have_text(['H1','H2','H4','H3','H5','H6','H1'])
    for index in range(3):
        outline.locator('button[aria-expanded]').first.click()
        expect(outline.locator('small')).to_have_count(2)
        outline.locator('button[aria-expanded]').first.click()
        outline.locator('button:has(small)').nth(index).press('Enter')
        assert label('본문').evaluate('e=>e.value.slice(0,e.selectionStart).split("\\n").length')==index+1
    click('미리보기')
    expect(outline.locator('small')).to_have_text(['H1','H2','H4','H3','H5','H6','H1'])
    click('집중 보기')
    p.set_viewport_size({'width':850,'height':390})
    click('집중 종료')
    click('작성')
    assert label('본문').input_value()==m2['content']['source'].replace('\r\n','\n')
    assert not errors,errors
    print('PASS V13 M2 hierarchy, duplicate jumps, fold, preview, rotation and no external traffic')

with tempfile.TemporaryDirectory() as folder,HTTPServer(('127.0.0.1',0),Mock) as mock:
    threading.Thread(target=mock.serve_forever,daemon=True).start()
    url='http://127.0.0.1:18433'
    secret=secrets.token_urlsafe()
    env=dict(os.environ,PUBLIC_ORIGIN=url,PORT='18433',BIND='127.0.0.1',OWNER_PASSWORD=secret,
             LLM_URL='http://127.0.0.1:'+str(mock.server_port),LLM_MODEL='mock',LLM_KEY='',DATA_DIR=folder)
    proc=subprocess.Popen(['node','server.mjs'],env=env)
    try:
        for _ in range(100):
            assert proc.poll() is None
            try:
                urllib.request.urlopen(url,timeout=1).close()
                break
            except OSError:time.sleep(.05)
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),headless=not ime,
                                       args=['--disable-gpu','--ozone-platform=x11','--gtk-version=3'] if ime else ['--disable-gpu'])
            run(browser,url,secret)
            browser.close()
    finally:
        proc.terminate()
        proc.wait()
        mock.shutdown()
