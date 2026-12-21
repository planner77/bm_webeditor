"""Disposable Chromium and model regression for structured editing."""
import json
import os
import re
import secrets
import socket
import subprocess
import tempfile
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def operation(before, text, block=1, start=0):
    return dict(op="replace" if before and text else "delete" if before else "add",
                block=block, **{"from": start, "to": start + len(before)}, before=before, text=text)


class Model(BaseHTTPRequestHandler):
    calls = []
    ready = threading.Event()
    ready.set()
    reply = "일반 제안"

    def do_POST(self):
        payload = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        user = json.loads(payload["messages"][1]["content"])
        self.calls.append(user)
        reply = type(self).reply
        answer = reply(user) if callable(reply) else reply
        if isinstance(answer, list):
            answer = json.dumps({"version": 1, "operations": answer}, ensure_ascii=False)
        self.ready.wait(5)
        try:
            self.send_response(200)
            self.end_headers()
            self.wfile.write(json.dumps({"choices": [{"message": {"content": answer}}]}).encode())
        except OSError:
            pass

    def log_message(self, *args):
        pass


def check_proposal(page, origin, secret, model):
    page.set_default_timeout(5500)
    errors,hosts = [],set()
    page.on("request", lambda request: hosts.add(request.url.split("/")[2]))
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda notice: notice.accept())

    def api(op, **data):
        response = page.request.post(origin + "/api", headers={"Origin": origin},
                                     data={"op": op, "protocolVersion": 2, **data})
        assert response.ok, (op, response.status, response.text())
        return response.json()

    def named(role, name):
        return page.get_by_role(role, name=name, exact=True)

    def button(name):
        return named("button", name)

    def open_doc(title):
        button(title).click()
        expect(page.get_by_label("제목", exact=True)).to_have_value(title)

    def structured():
        button("✦ AI").click()
        named("checkbox", "변경점 검토용 구조화 제안 요청").check()

    def prepare(operations):
        model.reply = operations
        button("제안 요청").click()

    def choose(name):
        box = named("checkbox", name)
        box.focus()
        page.keyboard.press("Space")
        expect(box).to_be_checked()

    api("login", password=secret)
    raw = "OUT one\r\ntwo\r\ntri KEEP"
    title = "proposal_markdown"
    saved = api("create", title=title, tags="", parent=None, requestId="proposal-md",
                content={"kind": "markdown", "source": raw})
    key = saved["id"]
    fixture = json.loads((Path(__file__).resolve().parents[1] / "model/r1.json").read_text())
    book = api("create", title="proposal_rich", tags="", parent=None, requestId="proposal-rich",
               content=fixture["content"], assets=fixture["assets"])
    page.goto(origin)
    open_doc(title)
    button("✦ AI").click()
    prepare("[일반 제안](https://example.invalid)")
    expect(button("본문 끝에 추가")).to_be_visible()
    expect(page.locator("dialog article a")).to_have_count(0)
    assert model.calls[-1]["body"] == raw and "JSON v1" not in model.calls[-1]["prompt"]
    page.keyboard.press("Escape")

    field = page.get_by_label("본문", exact=True)
    field.evaluate("""field=>{
      field.focus()
      field.setSelectionRange(4,15)
      document.dispatchEvent(new Event('selectionchange'))
    }""")
    structured()
    operations = [operation("one", "first"), operation("", "!", 2, 3), operation("tri", "", 3)]
    prepare(operations)
    apply = button("선택한 변경 적용")
    expect(apply).to_be_disabled()
    assert model.calls[-1]["body"] == "one\r\ntwo\r\ntri"
    assert "JSON v1" in model.calls[-1]["prompt"] and set(model.calls[-1]) == {"body", "prompt"}
    choose("교체 1")
    choose("추가 2")
    apply.press("Enter")
    applied = "OUT first\ntwo!\ntri KEEP"
    expect(field).to_have_value(applied)
    expect(field).to_be_focused()
    field.press("Control+z")
    expect(field).to_have_value(raw.replace("\r\n", "\n"))
    field.press("Control+y")
    expect(field).to_have_value(applied)
    field.press("End")
    field.press("x")
    field.press("Control+z")
    expect(field).to_have_value(applied)
    expect(page.get_by_text("초안 보존됨", exact=True)).to_be_visible()
    draft = next(row for row in api("drafts") if row["draftKey"] == f"doc_{key}")
    assert draft["change"]["content"]["source"] == applied.replace("\n", "\r\n")
    assert api("get", id=key)["content"]["source"] == raw and len(api("history", id=key)) == 1
    print("PASS AI05-02 selected Markdown add/replace, CRLF, keyboard and native undo/redo")

    page.reload()
    button("더보기").click()
    button("초안 복구").click()
    button("복구").click()
    expect(field).to_have_value(applied)
    structured()
    prepare([operation("first", "second", start=4), operation("bad", "x", 99)])
    expect(page.get_by_role("dialog").get_by_role("alert")).to_contain_text("편집 범위")
    expect(apply).to_have_count(0)
    page.keyboard.press("Escape")
    expect(field).to_have_value(applied)

    structured()
    prepare([operation("first", "<img src=https://invalid.example>", start=4)])
    expect(page.get_by_role("dialog").get_by_role("alert")).to_contain_text("편집 범위")
    expect(apply).to_have_count(0)
    page.keyboard.press("Escape")
    expect(field).to_have_value(applied)

    structured()
    prepare([operation("first", "second", start=4)])
    expect(apply).to_be_visible()
    button("제안 버리기").press("Enter")
    expect(apply).to_have_count(0)
    expect(button("제안 요청")).to_be_focused()
    page.keyboard.press("Escape")
    structured()
    expect(apply).to_have_count(0)
    prepare([operation("first", "second", start=4)])
    choose("교체 1")
    page.keyboard.press("Escape")
    structured()
    model.ready.clear()
    try:
        call_count = len(model.calls)
        prepare([operation("first", "late", start=4)])
        for _ in range(100):
            if len(model.calls) > call_count:
                break
            page.wait_for_timeout(20)
        assert len(model.calls) == call_count + 1
        expect(button("요청 취소")).to_be_visible()
        page.keyboard.press("Escape")
        expect(page.get_by_role("dialog", name="AI 도우미")).to_have_count(0)
        open_doc("proposal_rich")
    finally:
        model.ready.set()
    expect(apply).to_have_count(0)
    open_doc(title)
    button("더보기").click()
    button("초안 복구").click()
    button("복구").click()
    expect(field).to_have_value(applied)
    structured()
    prepare([operation("first", "second", start=4)])
    choose("교체 1")
    api("save", id=key, baseRev=1, title=title, tags="", parent=None, requestId="proposal-rival",
        content={"kind": "markdown", "source": "경합 변경"})
    apply.press("Enter")
    expect(page.get_by_role("dialog").get_by_role("alert")).to_contain_text("버전이 바뀌었습니다")
    page.keyboard.press("Escape")
    expect(field).to_have_value(applied)
    assert api("get", id=key)["content"]["source"] == "경합 변경"
    print("PASS AI05-03/04 invalid output rejected, late response blocked, draft recovery and saved conflict")

    open_doc("proposal_rich")
    editor = named("textbox", "서식 본문")
    expect(editor.locator("th[rowspan='2'][colspan='2']")).to_have_text("=1+1")
    structured()

    def rich_edits(user):
        parts = re.split(r"\r\n|\r|\n|\t", user["body"])
        return [operation("항목", "개요", parts.index("항목")+1),
                operation("1+", "", parts.index("=1+1")+1, 1)]

    prepare(rich_edits)
    choose("교체 1")
    choose("삭제 2 · 표 셀")
    page.set_viewport_size({"width": 390, "height": 820})
    dialog = page.get_by_role("dialog")
    assert dialog.evaluate("dialog=>dialog.scrollWidth<=dialog.clientWidth")
    if screenshot := os.getenv("BM_PROPOSAL_SHOT"):
        apply.scroll_into_view_if_needed()
        dialog.screenshot(path=screenshot, animations="disabled")
    apply.press("Enter")
    cell = editor.locator("th[rowspan='2'][colspan='2']")
    expect(cell).to_have_text("=1")
    expect(editor.locator("h6 strong")).to_have_text("개요")
    expect(editor).to_be_focused()
    editor.press("Control+z")
    expect(cell).to_have_text("=1+1")
    expect(editor.locator("h6 strong")).to_have_text("항목")
    editor.press("Control+y")
    expect(cell).to_have_text("=1")
    expect(editor.locator("h6 strong")).to_have_text("개요")
    expect(page.get_by_text("초안 보존됨", exact=True)).to_be_visible()
    draft = next(row for row in api("drafts") if row["draftKey"] == f"doc_{book['id']}")
    expected = fixture["content"]
    expected["document"]["blocks"][0]["content"][0]["text"] = "개요"
    expected["document"]["blocks"][2]["rows"][0]["cells"][0]["blocks"][0]["content"][0]["text"] = "=1"
    assert draft["change"]["content"] == expected
    assert draft["change"]["assets"] == fixture["assets"]
    assert api("get", id=book["id"])["rev"] == 1 and not errors, errors
    assert hosts == {origin.split("/")[2]}, hosts
    print("PASS AI05-02/04 rich marked text, merged cell, asset and unopened version preservation")


def main():
    with tempfile.TemporaryDirectory() as folder, ThreadingHTTPServer(("127.0.0.1", 0), Model) as model:
        threading.Thread(target=model.serve_forever, daemon=True).start()
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = str(sock.getsockname()[1])
        origin = "http://127.0.0.1:" + port
        secret = secrets.token_urlsafe()
        env = {key: value for key, value in os.environ.items() if not key.startswith(("AI_", "LLM_", "SOLO_"))}
        env.update(PUBLIC_ORIGIN=origin, OWNER_PASSWORD=secret, PORT=port, BIND="127.0.0.1",
                   DATA_DIR=folder, LLM_URL="http://127.0.0.1:" + str(model.server_port), LLM_MODEL="proposal-mock")
        proc = subprocess.Popen(["node", "server.mjs"], env=env)
        try:
            for _ in range(100):
                assert proc.poll() is None
                try:
                    urllib.request.urlopen(origin, timeout=1).close()
                    break
                except OSError:
                    time.sleep(.05)
            with sync_playwright() as driver:
                browser = driver.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-gpu"])
                check_proposal(browser.new_page(), origin, secret, Model)
                browser.close()
        finally:
            proc.terminate()
            proc.wait()
            model.shutdown()


if __name__ == "__main__":
    main()
