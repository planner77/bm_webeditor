"""Isolated P0 UI. Run from solo after build."""
import json, os, secrets, socket, subprocess, tempfile, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from perf import benchmark
from selection import check_selection
from integration import reply, integrate, manual_scope
from playwright.sync_api import sync_playwright, expect


class Mock(BaseHTTPRequestHandler):
    calls = []
    hold = threading.Event()

    def do_POST(self):
        data = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        self.calls.append(data)
        result = reply(data)
        self.hold.wait(5)
        self.send_response(200)
        self.end_headers()
        try:
            self.wfile.write(json.dumps(result).encode())
        except OSError:
            pass

    def log_message(self, *args):
        pass


def check(page, origin, secret):
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda error: errors.append(error))
    hosts = set()
    page.on("request", lambda r: hosts.add(r.url.split('/')[2]))
    page.goto(origin)
    label = lambda s: page.get_by_label(s, exact=True)
    button = lambda s: page.get_by_role('button', name=s, exact=True)
    click = lambda s: button(s).click()
    label("소유자 비밀번호").fill(secret)
    click("로그인")
    click("새 Markdown 문서")
    label("제목").fill("검토 초안")
    body = label("본문")
    body.fill("현재 편집 중")
    click("✦ AI")
    model = page.get_by_role("combobox", name="사용 모델", exact=True)
    expect(model).to_have_value("writer")
    path, structure = label("문서 경로·제목·태그"), label("표·병합 규칙")
    path.check()
    structure.check()
    model.press("ArrowDown")
    expect(path).not_to_be_checked()
    expect(structure).not_to_be_checked()
    structure.check()
    expect(model).to_have_value("review")
    assert "sample-private" not in page.content()
    click("제안 요청")
    expect(model).to_be_disabled()
    expect(button("요청 취소")).to_be_visible()
    for _ in range(100):
        if Mock.calls:
            break
        page.wait_for_timeout(20)
    assert len(Mock.calls) == 1 and Mock.calls[0]["model"] == "sample-private-b"
    click("요청 취소")
    expect(model).to_be_enabled()
    expect(structure).not_to_be_checked()
    Mock.hold.set()
    page.keyboard.press("Escape")
    expect(button("✦ AI")).to_be_focused()
    expect(body).to_have_value("현재 편집 중")
    click("✦ AI")
    expect(model).to_have_value("writer")
    click("제안 요청")
    expect(button("본문 끝에 추가")).to_be_visible()
    assert len(Mock.calls) == 2 and Mock.calls[-1]["model"] == "sample-private-a"
    page.keyboard.press("Escape")
    expect(body).to_have_value("현재 편집 중")
    click("✦ AI")
    path.check()
    structure.check()
    page.get_by_text("전송 내용 미리보기", exact=True).click()
    preview = json.loads(page.locator("dialog details .context").inner_text())
    click("제안 요청")
    expect(button("본문 끝에 추가")).to_be_visible()
    assert preview == json.loads(Mock.calls[-1]["messages"][1]["content"])
    expect(path).not_to_be_checked()
    expect(structure).not_to_be_checked()
    click("제안 요청")
    expect(button("본문 끝에 추가")).to_be_visible()
    assert set(json.loads(Mock.calls[-1]["messages"][1]["content"])) == {"prompt", "body"}
    page.keyboard.press("Escape")
    print("PASS AI02-04 preview and consent reset")
    assert not errors and hosts == {origin.split('/')[2]}
    print("PASS AI01-04 keyboard, cancel, selection, focus and draft")


with tempfile.TemporaryDirectory() as folder, ThreadingHTTPServer(("127.0.0.1", 0), Mock) as mock:
    threading.Thread(target=mock.serve_forever, daemon=True).start()
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = str(sock.getsockname()[1])
    origin = 'http://127.0.0.1:' + port
    secret = secrets.token_urlsafe()
    models = [dict(id=k, label=name, url='http://127.0.0.1:'+str(mock.server_port), model='sample-private-'+suffix,
                   contextWindow=131072, supportsTools=tools, supportsStream=False, keySlot=1)
              for k, name, suffix, tools in [('writer', '문서 작성', 'a', True), ('review', '검토', 'b', False)]]
    env = {k: v for k, v in os.environ.items() if not k.startswith(('LLM_', 'AI_', 'SOLO_'))}
    env.update(PUBLIC_ORIGIN=origin, OWNER_PASSWORD=secret, PORT=port, BIND='127.0.0.1', DATA_DIR=folder,
               AI_CONTEXT_MAX_TOKENS='70000', AI_TOOLS_ENABLED='true', AI_SEARCH_ENABLED='true',
               LLM_PROFILES=json.dumps(models), LLM_DEFAULT_PROFILE='writer', LLM_KEY_1='sample-private-key')
    env.update(AI_LOG_TOOL_CALLS='true', AI_LOG_TOKEN_USAGE='true')
    log = tempfile.TemporaryFile()
    proc = subprocess.Popen(['node', 'server.mjs'], env=env, stdout=log, stderr=log)
    try:
        for _ in range(100):
            assert proc.poll() is None
            try:
                urllib.request.urlopen(origin, timeout=1).close()
                break
            except OSError:
                time.sleep(.05)
        with sync_playwright() as driver:
            browser = driver.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--disable-gpu'])
            check(browser.new_page(), origin, secret)
            page = browser.new_page()
            integrate(page, origin, secret, Mock)
            benchmark(page, Mock)
            check_selection(browser.new_page(), origin, secret, Mock)
            proc.terminate()
            proc.wait()
            env.update(AI_CONTEXT_SELECTION_FIRST='false', AI_CONTEXT_MAX_TOKENS='600')
            proc = subprocess.Popen(['node', 'server.mjs'], env=env, stdout=log, stderr=log)
            for _ in range(100):
                assert proc.poll() is None
                try:
                    urllib.request.urlopen(origin, timeout=1).close()
                    break
                except OSError:
                    time.sleep(.05)
            manual_scope(browser.new_page(), origin, secret, Mock)
            browser.close()
    finally:
        proc.terminate()
        proc.wait()
        mock.shutdown()
        log.seek(0)
        output = log.read().decode()
        log.close()
        assert 'search_documents' in output and 'estimated' in output
        for marker in ['sample-private', '127.0.0.1', 'A-ONLY', 'D-OLD', 'B-PRIVATE', 'C-BIN',
                       'OUTSIDE', 'SECRET', 'private-tag', '같은 제목', '선택한 문단', secret]:
            assert marker not in output
        print('PASS I2 tool and token log allowlist')
