"""Run from solo after npm run build. Uses a temporary database and local mock."""
import json, os, secrets, subprocess, tempfile, time, threading, urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
from playwright.sync_api import sync_playwright, expect
from tests.codec.downloads import check_downloads
from tests.persistence.browser import check_persistence
from tests.integration.long_text import check_long_text

class Mock(BaseHTTPRequestHandler):
    requests = []
    def do_POST(self):
        payload = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        self.requests.append(json.loads(payload["messages"][1]["content"]))
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b'{"choices":[{"message":{"content":"Local suggestion"}}]}')

    def log_message(self, *args):
        pass

def check(page, browser, url, secret):
    page.set_default_timeout(4000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url)
    with open("package.json", encoding="utf-8") as package:
        expect(page.locator(".brand small")).to_have_text("v" + json.load(package)["version"])
    field = lambda s: page.get_by_label(s, exact=True)
    button = lambda s: page.get_by_role("button", name=s, exact=True)
    click = lambda s: button(s).click()
    field("소유자 비밀번호").fill(secret)
    click("로그인")
    click("새 Markdown 문서")
    title = '설비 운영 가이드'
    field("제목").fill(title)
    field("태그").fill("설비, 운영")
    field("본문").fill("## 점검 항목\n\n|설비|상태|\n|---|---|\n|Lift|정상|\n\n<script>alert(1)</script>")
    field("본문").press("Control+s")
    expect(button(title)).to_be_visible()
    click("미리보기")
    expect(page.locator("td").last).to_have_text("정상")
    assert page.locator("article script").count() == 0
    for width in [390, 768, 1024, 1440, 1920]:
        page.set_viewport_size({"width": width, "height": 850})
        if width == 390:
            click("문서함 접기")
        if width == 768:
            click("문서함 열기")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        expect(button("저장")).to_be_in_viewport()
        if os.getenv('BM_SHOTS'):
            page.screenshot(path=os.path.join(os.environ['BM_SHOTS'],str(width)+'.png'))
    click("공유")
    click("링크 발급")
    address = field("공유 주소").input_value()
    click("닫기")
    click("작성")
    field("본문").fill("private draft")
    click("✦ AI")
    expect(field("문서 경로·제목·태그")).not_to_be_checked()
    expect(field("사이트 구조·문서 스키마 설명")).not_to_be_checked()
    click("제안 요청")
    click("본문 끝에 추가")
    assert set(Mock.requests[0]) == {"prompt","body"}
    expect(field("본문")).to_have_value("private draft\n\nLocal suggestion")
    click("저장")
    expect(button("저장")).to_be_disabled()
    guest = browser.new_page()
    guest.goto(address)
    expect(guest.locator("article")).to_contain_text("점검 항목")
    expect(guest.locator("article")).not_to_contain_text("private draft")
    assert guest.locator("textarea").count() == 0
    click("기록")
    page.get_by_role("button", name="v1 ·").click()
    click("현재 위치에 새 버전으로 복원")
    expect(page.locator("main header small")).to_contain_text("v3")
    click("공유 중")
    click("공유 해제")
    expect(page.get_by_text("공유 해제 완료")).to_be_visible()
    guest.reload()
    expect(guest.get_by_text("유효하지 않거나 만료된 링크입니다.")).to_be_visible()
    click("닫기")
    click("더보기")
    click("하위 Markdown 문서 만들기")
    field("제목").fill("Hướng dẫn · "+"검증"*60)
    field("태그").fill("초안, sample")
    field("본문").fill("fixture")
    click("✦ AI")
    path_option = field("문서 경로·제목·태그")
    schema_option = field("사이트 구조·문서 스키마 설명")
    path_option.press("Space")
    expect(path_option).to_be_checked()
    schema_option.check()
    expect(page.locator("dialog .context").first).to_contain_text(title)
    expect(page.locator("dialog .context").first).to_contain_text("초안, sample")
    dialog = page.get_by_role("dialog", name="AI 도우미")
    for width in [390, 768, 1024, 1440, 1920]:
        page.set_viewport_size({"width": width, "height": 850})
        assert dialog.evaluate("el => el.scrollWidth <= el.clientWidth")
        button("제안 요청").scroll_into_view_if_needed()
        expect(button("제안 요청")).to_be_in_viewport()
        if os.getenv("BM_SHOTS"):
            dialog.evaluate("el => el.scrollTop = 0")
            dialog.screenshot(path=os.path.join(os.environ["BM_SHOTS"], f"ai-{width}.png"))
    assert len(Mock.requests) == 1
    click("제안 요청")
    expect(button("본문 끝에 추가")).to_be_visible()
    request = Mock.requests[1]
    assert request["document"]["ancestors"] == [title]
    assert request["document"]["tags"] == "초안, sample"
    assert set(request["document"]) == {"title","tags","ancestors"}
    assert set(request["structure"]) == {"site","books","versions","sharing"}
    assert request["body"] == "fixture" and "점검 항목" not in str(request)
    expect(path_option).not_to_be_checked()
    expect(schema_option).not_to_be_checked()
    page.keyboard.press("Escape")
    expect(button("✦ AI")).to_be_focused()
    button("✦ AI").press("Enter")
    expect(field("문서 경로·제목·태그")).not_to_be_checked()
    expect(field("사이트 구조·문서 스키마 설명")).not_to_be_checked()
    for option, key in [(path_option, "document"), (schema_option, "structure")]:
        option.check()
        click("제안 요청")
        expect(button("본문 끝에 추가")).to_be_visible()
        expect(option).not_to_be_checked()
        assert set(Mock.requests[-1]) == {"prompt", "body", key}
    assert len(Mock.requests) == 4
    click("닫기")
    expect(field("본문")).to_have_value("fixture")
    click("저장")
    expect(button(title+" 하위 문서")).to_be_visible()
    click("# 운영")
    expect(button("Hướng dẫn · "+"검증"*60)).to_have_count(0)
    click("내 문서 2")
    field("검색").fill("fixture")
    expect(button(title)).to_have_count(0)
    field("검색").fill("")
    click("더보기")
    page.once("dialog",lambda d:d.accept())
    click("휴지통으로 이동")
    click("휴지통 1")
    click("Hướng dẫn · "+"검증"*60)
    click("최상위로 복구")
    expect(button("내 문서 2")).to_be_visible()
    click("로그아웃")
    expect(field("소유자 비밀번호")).to_be_visible()
    assert not errors, errors
    print("PASS",browser.version,"5 widths, author, guest, mock, restore, search, trash")

with tempfile.TemporaryDirectory() as folder, HTTPServer(("127.0.0.1",0),Mock) as mock:
    threading.Thread(target=mock.serve_forever,daemon=True).start()
    url = "http://127.0.0.1:18431"
    secret = secrets.token_urlsafe()
    env = dict(os.environ, PUBLIC_ORIGIN=url, PORT="18431", BIND="127.0.0.1", OWNER_PASSWORD=secret,
               LLM_URL="http://127.0.0.1:"+str(mock.server_port), LLM_MODEL="mock", LLM_KEY="", DATA_DIR=folder)
    proc = subprocess.Popen(["node","server.mjs"],env=env)
    try:
        for _ in range(60):
            assert proc.poll() is None
            try:
                urllib.request.urlopen(url,timeout=1).close()
                break
            except OSError:
                time.sleep(.05)
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--disable-gpu"])
            check(browser.new_page(),browser,url,secret)
            check_downloads(browser,url,secret)
            check_persistence(browser,url,secret)
            check_long_text(browser,url,secret)
            browser.close()
    finally:
        proc.terminate()
        proc.wait()
        mock.shutdown()
