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
    if turn == 1:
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
    create("근거 B-PRIVATE")
    c = create("근거 C-BIN")
    api('trash', id=c['id'], rev=1)
    page.goto(origin)
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    label = lambda name: page.get_by_label(name, exact=True)
    button('＋ 새 문서').click()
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
    page.get_by_role('checkbox', name='같은 제목 · v2').check()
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
