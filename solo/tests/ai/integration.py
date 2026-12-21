"""End-to-end request consent, owner and saved-version isolation."""
import json
import os
from playwright.sync_api import expect


def reply(payload):
    user = json.loads(payload["messages"][1]["content"])
    if not user.get("documents"):
        return {"choices": [{"message": {"content": "제안 완료"}}]}
    ref = user["documents"][0]["docRef"]
    turn = len(payload["messages"]) // 2
    extended = user['documents'][0].get('past')
    if extended and turn == 1:
        name, args = 'compare_versions', dict(docRef=ref,offset=0,limit=2)
    elif extended and turn == 2:
        name, args = 'get_related_documents', dict(query='근거',limit=2)
    elif extended:
        return {"choices":[{"message":{"content":"[위조](https://example.invalid)"}}]}
    elif turn == 1:
        name, args = 'search_documents', dict(query='근거', limit=1)
    elif turn == 2:
        name, args = 'get_document_outline', dict(docRef=ref, offset=0, limit=1)
    elif turn == 3:
        blocks = json.loads(payload['messages'][-1]['content'])['items'][0]['blockRefs']
        name, args = 'get_document_blocks', dict(docRef=ref, blockRefs=blocks)
    else:
        return {"choices": [{"message": {"content": "자료 검토 완료"}, "finish_reason": "stop"}]}
    call = {'id': 'call'+str(turn), 'type': 'function', 'function': {'name': name, 'arguments': json.dumps(args)}}
    return {'choices': [{'message': {'role': 'assistant', 'content': None, 'tool_calls': [call]}, 'finish_reason': 'tool_calls'}]}


def integrate(page, origin, secret, mock):
    def api(op, **data):
        response = page.request.post(origin+'/api', headers={'Origin': origin}, data=dict(op=op, **data))
        assert response.ok, (op,response.status)
        return response.json()

    api('login', password=secret)
    def create(body):
        return api("create", parent=None, title="같은 제목", tags="private-tag", body=body)
    a = create("근거 D-OLD")
    current = api("save", **{**a,"body":"# 항목\n\n근거 A-ONLY"})
    link = api('share', id=a['id'], rev=2)
    b = create("근거 B-OLD")
    api("save", **{**b, "body":"근거 B-PRIVATE"})
    c = create("근거 C-BIN")
    api('trash', id=c['id'], rev=1)
    page.goto(origin)
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    label = lambda name: page.get_by_label(name, exact=True)
    button('새 Markdown 문서').click()
    label('제목').fill('비공개 작성')
    field = label('본문')
    source = 'OUTSIDE\n\n선택한 문단\n\nSECRET'
    field.fill(source)
    field.evaluate("el=>el.setSelectionRange(9,15)")
    expect(page.get_by_text('초안 보존됨',exact=True)).to_be_visible(timeout=6500)
    def snapshot():
        return [api("list"),api("history",id=a['id']),api("get",id=a['id']),
                api("drafts",protocolVersion=2),api("read",key=link["key"])]
    before = snapshot()
    assert before[2] == current
    start = len(mock.calls)
    button('✦ AI').click()
    label('이번 요청에서 조회 허용').check()
    page.get_by_role('checkbox', name='목록 2 · 같은 제목 · v2').check()
    label('제목·본문·태그 검색 허용').check()
    dialog = page.get_by_role('dialog')
    for width in [390,768,1024,1440,1920]:
        page.set_viewport_size({"width":width,"height":850})
        assert dialog.evaluate("el => el.scrollWidth <= el.clientWidth")
        if os.environ.get('BM_SHOTS'):
            dialog.evaluate("el => el.scrollTop=0")
            dialog.screenshot(path=os.path.join(os.environ['BM_SHOTS'],f'tools-{width}.png'))
    button('제안 요청').click()
    expect(button('본문 끝에 추가')).to_be_visible()
    expect(dialog).to_contain_text('조회한 저장본 · 같은 제목 v2')
    expect(label('이번 요청에서 조회 허용')).not_to_be_checked()
    flow = mock.calls[start:]
    assert len(flow)==4 and all(not x['stream'] for x in flow)
    wire = json.dumps(flow, ensure_ascii=False)
    assert 'A-ONLY' in wire
    for marker in ['OUTSIDE','SECRET','B-PRIVATE','C-BIN','D-OLD','private-tag',link['key']]:
        assert marker not in wire
    assert json.loads(flow[0]['messages'][1]['content'])['body']=='선택한 문단'
    assert snapshot()==before
    expect(field).to_have_value(source)
    page.get_by_role("combobox", name="사용 모델").select_option("review")
    expect(label("이번 요청에서 조회 허용")).to_have_count(0)
    button("제안 요청").click()
    expect(button('본문 끝에 추가')).to_be_visible()
    assert len(mock.calls)==start+5 and 'tools' not in mock.calls[-1]
    page.keyboard.press('Escape')
    print('PASS I2 selected draft, A only, 4 turns, DB history, draft, share unchanged and plain switch')

    button('✦ AI').click()
    label('이번 요청에서 조회 허용').check()
    page.get_by_role('checkbox', name='목록 2 · 같은 제목 · v2').check()
    label('문서 관계·표 구조·버전 조회와 근거 확인').check()
    version = dialog.get_by_role('spinbutton')
    expect(version).to_have_accessible_name('목록 2. 같은 제목 · v2와 비교할 이전 버전')
    version.fill('2')
    expect(button('제안 요청')).to_be_disabled()
    version.fill('1')
    label('제목·본문·태그 검색 허용').check()
    label('관련 문서 검색 허용').check()
    start = len(mock.calls)
    button('제안 요청').click()
    expect(dialog).to_contain_text('위조')
    expect(dialog.locator('a')).to_have_count(0)
    assert len(mock.calls) == start+3
    wire=json.dumps(mock.calls[start:],ensure_ascii=False)
    assert 'D-OLD' in wire and 'A-ONLY' in wire and 'B-PRIVATE' not in wire
    dialog.get_by_text('조회한 근거 확인',exact=False).click()
    source_button=dialog.get_by_role('button',name='같은 제목 · v1 · 블록 1')
    source_button.press('Enter')
    expect(dialog).to_contain_text('D-OLD')
    for width in [390,1440]:
        page.set_viewport_size({"width":width,"height":850})
        assert dialog.evaluate("el=>el.scrollWidth<=el.clientWidth")
        if os.environ.get('BM_SHOTS'):
            dialog.screenshot(path=os.path.join(os.environ['BM_SHOTS'],f'evidence-{width}.png'))
    api('trash',id=a['id'],rev=2)
    source_button.click()
    expect(dialog).to_contain_text('접근할 수 없거나')
    expect(dialog).not_to_contain_text('D-OLD')
    page.keyboard.press('Escape')
    expect(field).to_have_value(source)
    print('PASS AI06/07 opt-in version, local related, verified evidence, forged link, trash, focus')
    field.fill('# 승인 제목\n\n앞 문단\n\n선택\n\n제외 문단')
    field.evaluate("el=>el.setSelectionRange(el.value.indexOf('선택'),el.value.indexOf('선택')+2)")
    button('✦ AI').click()
    dialog.get_by_text('개요·주변 문단 추가',exact=False).click()
    label('문단 · 앞 문단').check()
    label('제목 · 승인 제목').check()
    button('제안 요청').click()
    expect(button('본문 끝에 추가')).to_be_visible()
    sent = json.loads(mock.calls[-1]['messages'][1]['content'])
    assert sent['excerpts']==[dict(kind='paragraph',text='앞 문단'),dict(kind='heading',text='승인 제목')]
    assert sent['body']=='선택' and '제외 문단' not in str(sent)
    page.keyboard.press('Escape')
    field.fill('a'*100000)
    button('✦ AI').click()
    expect(button('제안 요청')).to_be_disabled()
    expect(dialog).to_contain_text('초과')
    page.keyboard.press('Escape')
    field.evaluate("el=>el.setSelectionRange(95000,95500)")
    button('✦ AI').click()
    button('제안 요청').click()
    expect(button('본문 끝에 추가')).to_be_visible()
    assert json.loads(mock.calls[-1]['messages'][1]['content'])['body']=='a'*500
    page.keyboard.press('Escape')
    expect(field).to_have_value('a'*100000)
    print('PASS AI04-03 S1 short selection and full limit')


def manual_scope(page, origin, secret, mock):
    page.goto(origin)
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    page.get_by_label('소유자 비밀번호').fill(secret)
    button('로그인').click()
    button('새 Markdown 문서').click()
    field = page.get_by_label('본문', exact=True)
    field.fill("keep OUTSIDE")
    field.evaluate("el=>el.setSelectionRange(0,4)")
    button('✦ AI').click()
    scope = page.get_by_role("radio", name="선택 영역")
    expect(scope).not_to_be_checked()
    expect(page.get_by_role("radio", name="전체 문서")).not_to_be_checked()
    expect(button("제안 요청")).to_be_disabled()
    scope.check()
    page.get_by_label("표·병합 규칙").check()
    expect(button("제안 요청")).to_be_disabled()
    button('추가 자료 1개 제외하고 다시 확인').click()
    expect(button("제안 요청")).to_be_disabled()
    scope.check()
    button("제안 요청").click()
    expect(button("본문 끝에 추가")).to_be_visible()
    assert json.loads(mock.calls[-1]["messages"][1]["content"])["body"] == "keep"
    expect(scope).not_to_be_checked()
    expect(button("제안 요청")).to_be_disabled()
    print("PASS AI04-03 manual scope, over-budget reconfirmation and reset")
