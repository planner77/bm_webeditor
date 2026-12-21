"""Synthetic P0 authoring checks, also exercised against the isolated Compose install."""
import os
import secrets
import socket
import subprocess
import tempfile
import time
from playwright.sync_api import expect, sync_playwright
from lab import Client, OPENER


def author(browser, api):
    page = browser.new_page(viewport={'width':1440,'height':900})
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    name, value = api.cookie.split('=',1)
    page.context.add_cookies([dict(name=name,value=value,url=api.origin)])
    page.goto(api.origin)
    def click(label):
        page.get_by_role('button', name=label, exact=True).click()
    def save():
        page.keyboard.press('Control+s')
        expect(page.get_by_text('저장 완료',exact=True)).to_be_visible()
    title = page.get_by_label('제목',exact=True)
    editor = page.locator('.ProseMirror')
    expect(editor.locator(':scope > p')).to_have_count(1)
    assert not api.v2('drafts') and not api.v2('list')
    title.fill('Parent')
    save()
    parent = api.v2('get',id=1)
    blocks = parent['content']['document']['blocks']
    assert parent['rev']==1 and len(blocks)==1 and blocks[0]['type']=='paragraph' and not blocks[0]['content']
    click('더보기')
    click('하위 문서 만들기')
    expect(page.get_by_label('상위 문서')).to_have_value('1')
    editor.locator('p').click()
    page.keyboard.insert_text('한글 English Tiếng Việt')
    page.keyboard.press('Control+s')
    expect(page.get_by_role('alert')).to_contain_text('제목')
    expect(editor).to_contain_text('한글')
    page.once('dialog',lambda d:d.dismiss())
    click('＋ 새 문서')
    expect(editor).to_contain_text('한글')
    title.fill('Child')
    expect(page.get_by_text('초안 보존됨',exact=True)).to_be_visible(timeout=6500)
    draft, = api.v2('drafts')
    assert draft['baseRev']==0 and draft['change']['parent']==1
    assert draft['change']['content']['kind']=='rich' and draft['draftKey'].startswith('new_')
    page.reload()
    click('더보기')
    click('초안 복구')
    click('복구')
    expect(editor).to_contain_text('한글')
    save()
    child = api.v2('get',id=2)
    assert child['rev']==1 and child['content']==draft['change']['content']
    assert child['parent']==1 and not api.v2('drafts')
    assert child['content']['document']['blocks'][0]['id']!=blocks[0]['id']
    click('더보기')
    click('하위 Markdown 문서 만들기')
    expect(page.get_by_label('상위 문서')).to_have_value('2')
    expect(page.get_by_label('본문',exact=True)).to_have_value('')
    click('＋ 새 문서')
    expect(editor.locator(':scope > p')).to_have_count(1)
    expect(page.get_by_label('상위 문서')).to_have_value('')
    title.fill('Table')
    click('표 삽입')
    expect(editor.locator('td')).to_have_count(4)
    tail = editor.locator(':scope > table + p')
    expect(tail).to_have_count(1)
    page.keyboard.press('Control+z')
    expect(editor.locator('table')).to_have_count(0)
    page.keyboard.press('Control+y')
    expect(tail).to_have_count(1)
    last = editor.locator('td p').last
    last.click()
    page.keyboard.press('End')
    assert not last.evaluate("""el=>!el.dispatchEvent(new KeyboardEvent('keydown',
        {key:'ArrowDown',bubbles:true,cancelable:true,isComposing:true}))""")
    page.keyboard.press('ArrowDown')
    page.keyboard.insert_text('below')
    expect(tail).to_have_text('below')
    last.click()
    click('표 아래 문단')
    page.keyboard.insert_text('before-')
    expect(tail).to_have_text('before-below')
    tail.click()
    page.keyboard.press('End')
    editor.evaluate("""el=>{
        const dt=new DataTransfer()
        dt.setData('text/html','<table><tr><td rowspan="2" style="background-color:#aabbcc">A</td><td>B</td></tr><tr><td>C</td></tr></table>')
        el.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,clipboardData:dt}))
    }""")
    expect(tail).to_have_count(2)
    tail.last.click()
    page.keyboard.insert_text('after')
    save()
    current = api.v2('get',id=3)
    table, between, merged, after = current['content']['document']['blocks']
    first = merged['rows'][0]['cells'][0]
    assert first['rowspan']==2 and first['fill']=='#aabbcc'
    assert between['content'][0]['text']=='before-below' and after['content'][0]['text']=='after'
    link = api.v2('share',id=3,rev=1)
    visible = api.v2('read',key=link['key'])['display']
    assert visible[-1]==dict(type='paragraph',content=after['content']) and visible[-2]['rows'][0]['cells'][0]['rowspan']==2
    api.v2('revoke',id=3)
    page.reload()
    expect(tail.last).to_have_text('after')
    assert api.v2('get',id=3)['content']==current['content']
    only = dict(kind='rich',document=dict(format='bm.document',schemaVersion=1,blocks=[merged]))
    saved = api.v2('create',requestId='only',title='Only',content=only,tags='',parent=None)
    page.reload()
    click('Only')
    expect(editor.locator('table')).to_have_count(1)
    expect(tail).to_have_count(0)
    last.click()
    page.keyboard.press('End')
    assert api.v2('get',id=saved['id'])['content']==only
    page.keyboard.press('ArrowDown')
    expect(tail).to_have_count(1)
    page.keyboard.press('Control+z')
    expect(tail).to_have_count(0)
    page.keyboard.press('Control+y')
    expect(tail).to_have_count(1)
    tail.click()
    page.keyboard.insert_text('draft-after')
    expect(page.get_by_text('초안 보존됨',exact=True)).to_be_visible(timeout=6500)
    page.reload()
    click('더보기')
    click('초안 복구')
    click('복구')
    expect(tail).to_have_text('draft-after')
    save()
    assert api.v2('get',id=saved['id'])['content']['document']['blocks'][0]==merged
    assert api.v2('version',id=saved['id'],version=1)['content']==only
    print('PASS #63 insert, paste, undo/redo, button, click, ArrowDown, IME guard, merged table draft and history')
    assert not errors,errors
    page.close()
    print('PASS #62 title only, missing title guard, discard cancel, child draft claim, rev1, explicit Markdown')


def local():
    with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
        with socket.socket() as sock:
            sock.bind(('127.0.0.1',0))
            port = str(sock.getsockname()[1])
        origin = 'http://127.0.0.1:'+port
        secret = secrets.token_urlsafe()
        env = {k:v for k,v in os.environ.items() if not k.startswith(('SOLO_','LLM_','AI_'))}
        env.update(PUBLIC_ORIGIN=origin,PORT=port,BIND='127.0.0.1',OWNER_PASSWORD=secret,DATA_DIR=folder)
        proc = subprocess.Popen(['node','server.mjs'],env=env)
        try:
            for _ in range(100):
                assert proc.poll() is None
                try:
                    OPENER.open(origin+'/readyz',timeout=1).close()
                    break
                except OSError:
                    time.sleep(.05)
            api = Client(origin,None)
            api.call('login',password=secret)
            browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
            author(browser,api)
            browser.close()
        finally:
            proc.terminate()
            proc.wait()


if __name__=='__main__':
    local()
