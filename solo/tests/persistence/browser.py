"""Use a separate session on the existing ephemeral server, after the V02 oracle."""
import json
from pathlib import Path
from playwright.sync_api import expect


def check_persistence(browser, origin, secret):
    page = browser.new_page()
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda _: errors.append("page"))
    page.on("request", lambda req: None if req.url.startswith(origin + "/") else errors.append("external"))
    page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin + "/") else route.abort())

    def api(op, **fields):
        response = page.request.post(origin + "/api", headers={"Origin": origin}, data=dict(op=op, **fields))
        assert response.ok, response.status
        return response.json()

    api("login", password=secret)
    md = api("create", title="V03-MD", tags="", parent=None, body="original\r\n")
    model = json.loads((Path(__file__).resolve().parents[1] / "model/adr.json").read_text())
    api("create", title="V03-Rich", tags="", parent=None, protocolVersion=2,
        requestId="browser", content=dict(kind="rich", document=model))
    page.goto(origin)
    alert = page.get_by_role("alert")
    field = page.get_by_label("본문", exact=True)
    expect(alert).to_contain_text("서식 문서")
    for width in [390, 768, 1024, 1440, 1920]:
        page.set_viewport_size({"width": width, "height": 850})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        expect(alert).to_be_visible()
    page.get_by_role("button", name="V03-MD", exact=True).press("Enter")
    expect(field).to_have_value("original\n")
    page.get_by_label("제목", exact=True).fill("V03-renamed")
    field.press("Control+s")
    expect(page.get_by_text("저장 완료", exact=True)).to_be_visible()
    latest = api("get", id=md["id"])
    assert latest["body"].encode() == b"original\r\n"
    field.fill("local draft")
    api("save", **{**latest, "body": "other tab"})
    field.press("Control+s")
    expect(alert).to_contain_text("다른 창")
    expect(field).to_have_value("local draft")
    assert api("get", id=md["id"])["body"] == "other tab"
    page.context.clear_cookies()
    field.press("Control+s")
    expect(alert).to_contain_text("다시 로그인")
    page.get_by_label("소유자 비밀번호", exact=True).fill(secret)
    page.get_by_role("button", name="로그인", exact=True).press("Enter")
    expect(field).to_have_value("local draft")
    assert api("get", id=md["id"])["body"] == "other tab"
    for size in (59999, 60000, 60001):
        response = page.request.post(origin + "/api", headers={"Origin": origin},
                                    data=dict(op="assist", body="x" * size, prompt="mock"))
        assert response.status == (400 if size > 60000 else 200)
    assert not errors, errors
    page.close()
    print("PASS V03 legacy rich alert at 5 widths, keyboard, CRLF, stale draft and re-login, no external requests")
