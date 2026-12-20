"""S1 persistence, native undo and session boundaries on the existing disposable server."""
import json
from pathlib import Path
from playwright.sync_api import expect


def check_long_text(browser, origin, password):
    context = browser.new_context()
    page = context.new_page()
    page.set_default_timeout(6000)
    errors, operations = [], []
    page.on('pageerror', lambda _: errors.append('page'))

    def route(request, log):
        if not request.request.url.startswith(origin+'/'):
            errors.append('external')
            request.abort()
        else:
            if request.request.url == origin+'/api':
                log.append(request.request.post_data_json['op'])
            request.continue_()

    def api(op, **data):
        result = page.request.post(origin+'/api', headers={'Origin':origin}, data=dict(op=op, **data))
        assert result.ok, (op, result.status)
        return result.json()

    page.route('**/*', lambda r: route(r,operations))
    api('login', password=password)
    # A slow or failed first read must leave a usable login screen.
    waiting = context.new_page()
    waiting.set_default_timeout(6000)
    waiting.on('pageerror', lambda _: errors.append('opening'))
    pending = []
    def delay(request):
        if request.request.url == origin+'/api' and request.request.post_data_json['op']=='workspace':
            pending.append(request)
        else:
            route(request, [])
    waiting.route('**/*', delay)
    waiting.goto(origin, wait_until='domcontentloaded')
    expect(waiting.get_by_role('status')).to_have_text('문서함을 여는 중…')
    expect(waiting.get_by_label('소유자 비밀번호')).to_have_count(0)
    assert len(pending)==1
    pending[0].fulfill(status=503, json={'error':'검사 중'})
    expect(waiting.get_by_label('소유자 비밀번호')).to_be_focused()
    expect(waiting.get_by_role('alert')).to_have_text('검사 중')
    waiting.close()

    # V12 M1. An active session must not briefly focus a password field.
    fixtures = json.loads((Path(__file__).parents[1]/'codec/originals.json').read_text())
    short = fixtures[3]+fixtures[4]
    short_doc = api('create', title='M1-typing', body=short, parent=None, tags='')
    tab = context.new_page()
    tab.set_default_timeout(6000)
    initial = []
    tab.route('**/*', lambda r: route(r,initial))
    tab.on('pageerror', lambda _: errors.append('short'))
    tab.add_init_script("""window.passwordFocus=0
      document.addEventListener('focus',e=>{
        if(e.target.type==='password')window.passwordFocus++
      },true)""")
    tab.goto(origin)
    expect(tab.get_by_label('제목',exact=True)).to_have_value('M1-typing')
    field = tab.get_by_label('본문',exact=True)
    assert field.input_value()==short.replace('\r\n','\n')
    assert initial==['workspace']
    stamp = tab.evaluate('''time=>new Date(time).toLocaleString('ko-KR',
                         {dateStyle:'short',timeStyle:'short'})''',short_doc['updated'])
    expect(tab.locator('.bar small')).to_have_text('v1 · '+stamp)
    count = tab.evaluate('value=>value.length.toLocaleString()',short)
    expect(tab.locator('.paper footer small').first).to_have_text('Markdown · '+count+'자')
    status = tab.get_by_role('status')
    expect(status).to_have_text('')
    assert '미보존 변경' not in status.aria_snapshot()
    assert status.evaluate("el=>getComputedStyle(el,'::before').visibility")=='hidden'
    field.focus()
    def top():
        return field.evaluate('el=>el.getBoundingClientRect().top')
    before = top()
    field.press('x')
    expect(status).to_contain_text('미보존 변경')
    assert '미보존 변경' in status.aria_snapshot()
    after = top()
    focus = tab.evaluate('passwordFocus')
    assert (focus,after)==(0,before), (focus,before,after)
    assert field.evaluate('el=>el.selectionStart===1 && el.value.startsWith("x")')
    field.press('Control+s')
    expect(tab.get_by_role('status')).to_have_text('저장 완료')
    assert top()==before and initial==['workspace','sync']
    # Reopen without a save notice. Stress wrapping with 2x status text.
    tab.set_viewport_size({'width':390,'height':900})
    tab.reload()
    expect(tab.get_by_label('제목',exact=True)).to_have_value('M1-typing')
    status.evaluate("el=>el.parentElement.style.fontSize='24px'")
    field.focus()
    narrow = top()
    height = status.evaluate('el=>el.parentElement.offsetHeight')
    assert height>60 and '미보존 변경' not in status.aria_snapshot()
    field.press('y')
    expect(status).to_contain_text('미보존 변경')
    assert top()==narrow and status.evaluate('el=>el.parentElement.offsetHeight')==height
    assert tab.evaluate('passwordFocus')==0 and not errors
    tab.close()
    print('PASS I48-P01 M1 stable opening, first input and save')
    source = 'plain paragraph 123\n'*5000
    doc = api('create', title='S1-typing', body=source, parent=None, tags='')
    field = page.get_by_label('본문', exact=True)
    page.goto(origin)
    expect(page.get_by_label('제목', exact=True)).to_have_value('S1-typing')
    assert operations == ['workspace']
    def check_count(length):
        label = page.evaluate('value=>value.toLocaleString()', length)
        expect(page.locator('.paper footer small').first).to_have_text('Markdown · '+label+'자')
    check_count(len(source))
    assert field.input_value() == source
    # A caret at EOF makes the first focus scroll through the whole document
    # before the first edit at the beginning, even after setSelectionRange.
    position = 'el=>[el.selectionStart,el.selectionEnd,el.scrollTop]'
    assert field.evaluate(position) == [0,0,0]
    field.focus()
    assert field.evaluate(position) == [0,0,0]
    field.evaluate('el=>el.setSelectionRange(0,0)')
    page.keyboard.press('x')
    assert field.input_value() == 'x'+source
    check_count(len(source)+1)
    # The memoized tree must use the latest dirty state.
    dialogs=[]
    def cancel(dialog):
        dialogs.append(dialog.type)
        dialog.dismiss()
    page.once('dialog', cancel)
    page.locator('.tree').get_by_title('S1-typing', exact=True).click()
    assert dialogs == ['confirm'] and field.input_value() == 'x'+source
    field.focus()
    page.keyboard.press('Control+z')
    assert field.input_value() == source
    page.keyboard.press('Control+y')
    assert field.input_value() == 'x'+source
    assert field.evaluate('el=>el.selectionStart===1&&el.selectionEnd===1')
    field.press('Control+s')
    expect(page.get_by_text('저장 완료', exact=True)).to_be_visible()
    assert operations == ['workspace','sync']
    assert api('get', id=doc['id'])['body'] == 'x'+source
    field.evaluate('el=>el.setSelectionRange(0,1)')
    page.get_by_title('굵게', exact=True).click()
    assert field.input_value() == '**x**'+source
    expect(page.get_by_text('초안 보존됨', exact=True)).to_be_visible()
    drafts = api('drafts', protocolVersion=2)
    assert any(d['change']['content']['source']=='**x**'+source for d in drafts
               if d['draftKey']=='doc_'+str(doc['id']))
    page.once('dialog', lambda d:d.accept())
    page.reload()
    expect(page.get_by_role('status')).to_contain_text('서버 초안')
    assert field.input_value() == 'x'+source
    assert len(api('history',id=doc['id'])) == 2
    for name in ('더보기','초안 복구','복구'):
        page.get_by_role('button',name=name,exact=True).click()
    expect(field).to_have_value('**x**'+source)
    field.evaluate('el=>{el.focus();el.setSelectionRange(2,3)}')
    page.context.clear_cookies()
    field.press('Control+s')
    page.get_by_label('소유자 비밀번호').fill(password)
    page.get_by_role('button',name='로그인',exact=True).click()
    expect(field).to_be_visible()
    assert field.input_value() == '**x**'+source
    assert field.evaluate('el=>[el.selectionStart,el.selectionEnd]') == [2,3]
    assert len(api('history',id=doc['id'])) == 2
    assert operations.count('workspace') == 2 and not errors
    # Open a fixed version with the owner's cookie. Only read may run.
    key = api('share',id=doc['id'],rev=2)['key']
    guest = context.new_page()
    guest_ops=[]
    guest.route('**/*', lambda r: route(r,guest_ops))
    guest.goto(origin+'/#read='+key)
    expect(guest.locator('article h1')).to_have_text('S1-typing')
    assert guest_ops == ['read'] and not errors
    guest.close()
    context.close()
    print('PASS I48-P01 S1 workspace, undo/redo, selection, save, toolbar, recovery and re-login')
