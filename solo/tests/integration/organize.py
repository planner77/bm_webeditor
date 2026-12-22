"""Isolated synthetic editor and local volume contract."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
from playwright.sync_api import expect
from p0 import local


def exercise(browser,api,folder):
    page=browser.new_page(viewport={'width':1280,'height':800})
    page.set_default_timeout(5000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    name,value=api.cookie.split('=',1)
    page.context.add_cookies([dict(name=name,value=value,url=api.origin)])
    page.goto(api.origin)
    def button(text):
        return page.get_by_role('button',name=text,exact=True)
    def click(text):
        button(text).click()
    def field(text):
        return page.get_by_label(text,exact=True)
    def save():
        page.keyboard.press('Control+s')
        expect(page.get_by_text('저장 완료',exact=True)).to_be_visible()
    def create(title):
        field('폴더 이름').fill(title)
        click('폴더 만들기')
        expect(field('제목')).to_have_value(title)
    editor=page.locator('.ProseMirror')
    click('새 폴더')
    create('설계 자료')
    assert field('제목').bounding_box()['height']<=38
    editor.locator('p').click()
    page.keyboard.insert_text('분기별 이미지와 설명')
    save()
    click('설계 자료 작업')
    click('하위 폴더 만들기')
    create('시안')
    click('＋ 새 문서')
    field('제목').fill('도표')
    save()
    button('도표').drag_to(button('시안'))
    expect(field('상위 문서')).to_have_value('2')
    button('설계 자료').drag_to(button('도표'))
    expect(page.get_by_role('alert')).to_contain_text('하위 문서 아래')
    click('도표 작업')
    assert not field('이동 위치').locator('[value="3"]').count()
    field('이동 위치').select_option('')
    click('이동')
    expect(field('상위 문서')).to_have_value('')
    button('도표').drag_to(button('시안'))
    expect(field('상위 문서')).to_have_value('2')
    assert api.v2('get',id=3)['rev']==4
    click('설계 자료 하위 문서')
    expect(button('시안')).to_be_hidden()
    click('설계 자료 하위 문서')
    divider=page.get_by_role('separator',name='패널 너비')
    x=divider.bounding_box()['x']+5
    page.mouse.move(x,220)
    page.mouse.down()
    page.mouse.move(x+68,220,steps=6)
    page.mouse.up()
    assert divider.bounding_box()['x']==x-5+68
    pos=editor.bounding_box()['y']
    click('글자·셀 ＋')
    expect(button('취소선')).to_be_visible()
    assert pos==editor.bounding_box()['y']
    page.keyboard.press('Escape')
    expect(button('취소선')).to_be_hidden()
    print('PASS folder body, nested creation, drag, cycle, keyboard move, resize, compact title and popover')

    png=page.evaluate("""async()=>{
      const canvas=document.createElement('canvas')
      canvas.width=300;canvas.height=100
      const ctx=canvas.getContext('2d')
      ctx.fillStyle='#eff6f4';ctx.fillRect(0,0,300,100)
      ctx.fillStyle='#116b60'
      for(let i=0;i<6;i++)ctx.fillRect(20+i*45,80-(i+1)*11,32,(i+1)*11)
      const blob=await new Promise(resolve=>canvas.toBlob(resolve))
      return [...new Uint8Array(await blob.arrayBuffer())]
    }""")
    editor.locator('p').click()
    with page.expect_file_chooser() as fc:
        click('이미지')
    fc.value.set_files(dict(name='chart.png',mimeType='image/png',buffer=bytes(png)))
    click('캡션 추가')
    field('캡션').fill('그림 1 · 진행 추이')
    field('대체 텍스트').fill('증가하는 막대그래프')
    click('적용')
    expect(editor.locator('figcaption')).to_have_text('그림 1 · 진행 추이')
    assert editor.locator('img').evaluate('async el=>{await el.decode();return el.naturalWidth}')==300
    save()
    baseline=api.v2('get',id=3)
    assert baseline['content']['document']['schemaVersion']==1
    editor.locator('p').last.click()
    click('표 삽입')
    editor.locator('td p').first.click()
    page.keyboard.insert_text('m2')
    page.keyboard.press('Shift+ArrowLeft')
    click('글자·셀 ＋')
    click('위 첨자')
    click('글자·셀 −')
    page.keyboard.press('End')
    click('미주 삽입')
    page.keyboard.insert_text('복합 미주')
    click('미주 1 본문으로')
    page.keyboard.press('Shift+F10')
    page.get_by_role('menuitem',name='오른쪽 병합').click()
    expect(editor.locator('td')).to_have_count(3)
    expect(page.get_by_text('초안 보존됨',exact=True)).to_be_visible(timeout=6500)
    page.reload()
    click('더보기')
    click('초안 복구')
    click('복구')
    expect(editor.locator('td sup').first).to_have_text('2')
    expect(editor.locator('figcaption')).to_have_text('그림 1 · 진행 추이')
    expect(editor.locator('.note-body p')).to_have_text('복합 미주')
    save()
    assert api.v2('version',id=3,version=baseline['rev'])['content']==baseline['content']
    current=api.v2('get',id=3)
    assert current['assets']==baseline['assets'] and current['content']['document']['schemaVersion']==2
    asset,=current['assets']
    disk=Path(folder)/'solo.db.images'/(asset['id']+'.png')
    original=disk.read_bytes()
    disk.write_bytes(original[:-1]+bytes([original[-1]^1]))
    api.v2('save',expected=422,id=3,baseRev=current['rev'],title='도표',tags='',metadataOnly=True,parent=None,requestId='move')
    api.v2('restore',expected=422,id=3,baseRev=current['rev'],version=current['rev'],requestId='restore')
    assert api.v2('get',id=3)==current
    disk.write_bytes(original)
    key=api.v2('share',id=3,rev=current['rev'])['key']
    guest=json.dumps(api.v2('read',key=key),ensure_ascii=False)
    assert '비공개 첨부' in guest and all(text not in guest for text in [asset['id'],'그림 1','막대그래프'])
    click('미리보기')
    expect(page.locator('article img')).to_have_attribute('alt','증가하는 막대그래프')
    click('작성')
    if os.getenv('BM_PRIVATE_SCREEN'):
        click('글자·셀 ＋')
        page.screenshot(path=os.environ['BM_PRIVATE_SCREEN'])
        page.keyboard.press('Escape')
        page.screenshot(path=os.environ['BM_PRIVATE_SCREEN']+'.body.png')
    page.reload()
    expect(editor.locator('img:not(.ProseMirror-separator)')).to_have_count(1)
    expect(editor.locator('.note-body p')).to_have_text('복합 미주')
    editor.locator('td p').first.click()
    page.keyboard.press('Shift+F10')
    page.get_by_role('menuitem',name='표 삭제').click()
    expect(editor.locator('.note-body')).to_have_count(0)
    click('캡션 편집')
    click('이미지 삭제')
    expect(editor.locator('img')).to_have_count(0)
    click('실행 취소')
    expect(editor.locator('img')).to_have_count(1)
    click('다시 실행')
    expect(editor.locator('img')).to_have_count(0)
    save()
    editor.locator('p').last.click()
    editor.evaluate("""(el,png)=>{
        const data=new DataTransfer()
        data.setData('text/plain','a\\tb')
        data.items.add(new File([new Uint8Array(png)],'preview.png',{type:'image/png'}))
        el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}))
    }""",png)
    expect(editor.locator('table')).to_have_count(1)
    expect(editor.locator('img')).to_have_count(0)
    click('실행 취소')
    expect(editor.locator('table')).to_have_count(0)
    page.context.grant_permissions(['clipboard-read','clipboard-write'],origin=api.origin)
    editor.locator('p').last.click()
    page.evaluate("""async bytes=>navigator.clipboard.write([new ClipboardItem({
        'image/png':new Blob([new Uint8Array(bytes)],{type:'image/png'})})])""",png)
    page.keyboard.press('Control+v')
    expect(editor.locator('img')).to_have_count(1)
    expect(page.get_by_text('초안 보존됨',exact=True)).to_be_visible(timeout=6500)
    draft,=api.v2('drafts')
    other,=draft['change']['assets']
    assert other['id']!=asset['id']
    print('PASS menu and Ctrl+V, captions, alt text, preview, reload, redaction, delete undo redo and draft')

    url=api.origin+'/images'
    src=url+'/'+asset['id']
    assert browser.new_context().request.get(src).status==401
    assert page.request.get(src).status==200
    assert page.request.get(src+'/invalid').status==404
    assert page.request.get(url+'/%2e%2e%2fsolo.db').status==404
    def upload(data,origin=api.origin,mime='image/png'):
        return page.request.post(url,headers={'Origin':origin,'Content-Type':mime},data=data).status
    assert upload(bytes(png),'https://invalid.example')==403
    assert upload(bytes(png),mime='image/svg+xml')==415
    assert upload(b'<svg/>')==422 and upload(bytes(png[:-1]))==422
    path=Path(folder)
    snap=path/'snapshot.db'
    dest=path/'fresh'
    def copy(mode,where,success=True):
        result=subprocess.run(['node','backup.mjs',mode,str(snap)],env=dict(os.environ,DATA_DIR=str(where)),capture_output=True)
        assert (result.returncode==0)==success,result.stderr[-300:]
    copy('backup',path)
    copy('backup',path,False)
    side=path/'snapshot.db.images'
    file=side/(asset['id']+'.png')
    data=file.read_bytes()
    assert hashlib.sha256(data).hexdigest()==asset['sha256']
    file.unlink()
    copy('restore',dest,False)
    file.symlink_to(snap)
    copy('restore',dest,False)
    file.unlink()
    file.write_bytes(data[:-1])
    copy('restore',dest,False)
    assert not (dest/'solo.db').exists() and not (dest/'solo.db.images').exists()
    file.write_bytes(data)
    copy('restore',dest)
    for a in [asset,other]:
        assert hashlib.sha256((dest/'solo.db.images'/(a['id']+'.png')).read_bytes()).hexdigest()==a['sha256']
    copy('restore',dest,False)
    assert not errors,errors
    page.close()
    print('PASS auth, origin, path, invalid files, history and draft backup, missing/symlink/corrupt failure, isolated restore')


if __name__=='__main__':
    local(exercise)
