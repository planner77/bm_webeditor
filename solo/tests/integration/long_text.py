"""S1 persistence, native undo and session boundaries on the existing disposable server."""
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
    source = 'plain paragraph 123\n'*5000
    doc = api('create', title='S1-typing', body=source, parent=None, tags='')
    field = page.get_by_label('본문', exact=True)
    page.goto(origin)
    expect(page.get_by_label('제목', exact=True)).to_have_value('S1-typing')
    assert operations == ['workspace']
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
