"""V02 uses the existing disposable Solo server. Seed through the API to preserve CRLF."""
import hashlib
import json
from pathlib import Path

from playwright.sync_api import expect


def check_downloads(browser, origin, secret):
    here = Path(__file__).resolve().parent
    inputs = json.loads((here / "originals.json").read_text(encoding="utf-8"))
    inputs.append(json.loads((here.parent / "model/m2.json").read_text(encoding="utf-8"))["content"]["source"])
    # An empty blockquote cannot satisfy the v1 minimum block count.
    inputs.append("> ")
    expected = ["e3b0c44298fc", "fa22cdfb3221", "2f25494e407d", "a10bfaf4eae2",
                "25cadb02d029", "870048a2cfaf", "5ff6dfa5ed38", "7271d2e8d3ee"]
    assert len(inputs) == 9
    page = browser.new_page()
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda _: errors.append("page"))
    page.on("request", lambda req: None if req.url.startswith(origin + "/") else errors.append("external"))
    page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin + "/") else route.abort())

    def api(op, **data):
        res = page.request.post(origin + "/api", headers={"Origin": origin}, data=dict(op=op, **data))
        assert res.ok, res.status
        return res.json()

    def click(name):
        page.get_by_role("button", name=name, exact=True).click()

    api("login", password=secret)
    for i, source in enumerate(inputs):
        title = "V02-" + str(i + 1)
        doc = api("create", title=title, parent=None, body=source, tags="")
        page.goto(origin)
        expect(page.get_by_label("제목", exact=True)).to_have_value(title)
        assert page.get_by_label("본문", exact=True).input_value() == source.replace("\r\n", "\n")
        click("미리보기")
        expect(page.locator("article")).to_be_visible()
        expect(page.locator("article script, article iframe")).to_have_count(0)
        if i == 6:
            expect(page.locator("article table")).to_have_count(0)
        if i == 7:
            expect(page.locator("article pre")).to_contain_text("# 코드")
        click("작성")
        click("더보기")
        with page.expect_download() as download:
            click("본문 .md 내보내기")
        raw = download.value.path().read_bytes()
        assert raw == source.encode("utf-8")
        if i < len(expected):
            assert hashlib.sha256(raw).hexdigest().startswith(expected[i])
        assert api("get", id=doc["id"]) == doc
        assert len(api("history", id=doc["id"])) == 1
    assert not errors, errors
    page.close()
    print("PASS V02", len(inputs), "preview, original bytes, unchanged revisions, loopback only")
