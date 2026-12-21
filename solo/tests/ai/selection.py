"""Selection and editing-state regressions for the isolated AI browser suite."""
import json
from pathlib import Path

from playwright.sync_api import expect


MULTILINGUAL = "한글 English 中文 Tiếng Việt 🙂 e\u0301"


def _paragraph(key, text):
    return {"type": "paragraph", "id": key, "content": [{"type": "text", "text": text}]}


def _rich_fixture():
    fixture = json.loads((Path(__file__).resolve().parents[1] / "model/r1.json").read_text())
    blocks = fixture["content"]["document"]["blocks"]
    table = next(block for block in blocks if block["type"] == "table")
    # Keep the R1 merged header and add a neighbor in each row.
    table["columns"].append(None)
    for index, row in enumerate(table["rows"], start=1):
        row["cells"].append({
            "id": f"selection-cell-{index}", "col": 2, "rowspan": 1, "colspan": 1,
            "blocks": [_paragraph(f"selection-row-{index}", f"행{index}")],
        })
    blocks[:0] = [
        _paragraph("selection-first", f"RICH_BEFORE {MULTILINGUAL}"),
        _paragraph("selection-second", "두 번째 RICH_AFTER"),
    ]
    return fixture["content"], fixture["assets"]


def _markdown_range(field, text):
    return field.evaluate("""(field, text) => {
      field.focus();
      const start = field.value.indexOf(text);
      if (start < 0) throw Error('Missing Markdown selection fixture');
      field.setSelectionRange(start, start + text.length);
      document.dispatchEvent(new Event('selectionchange'));
      return [field.selectionStart, field.selectionEnd];
    }""", text)


def _rich_range(editor, first, last, prefix="", suffix=""):
    return editor.evaluate("""(editor, [first, last, prefix, suffix]) => {
      editor.focus();
      const start = editor.querySelector(first).firstChild;
      const end = editor.querySelector(last).firstChild;
      const selection = window.getSelection();
      selection.setBaseAndExtent(start, prefix.length, end, end.length - suffix.length);
      document.dispatchEvent(new Event('selectionchange'));
      return selection.toString();
    }""", [first, last, prefix, suffix])


def check_selection(page, origin, secret, mock):
    page.set_default_timeout(5000)

    def api(op, **data):
        response = page.request.post(
            origin + "/api", headers={"Origin": origin}, data={"protocolVersion": 2, "op": op, **data}
        )
        assert response.ok, (op, response.status, response.text())
        return response.json()

    def seed(title, content, **data):
        entry = api("create", parent=None, title=title, tags="SELECTION_PRIVATE_TAG",
                    requestId=title, content=content, **data)
        return entry["id"], api("get", id=entry["id"]), api("history", id=entry["id"])

    api("login", password=secret)
    saved_text = f"MD_BEFORE {MULTILINGUAL}\r\n둘째 줄 MD_AFTER"
    markdown = seed("SELECTION_MARKDOWN", {"kind": "markdown", "source": saved_text})
    rich_content, assets = _rich_fixture()
    rich = seed("SELECTION_RICH", rich_content, assets=assets)
    page.goto(origin)

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def open_doc(entry):
        button(entry[1]["title"]).click()
        expect(page.get_by_label("제목", exact=True)).to_have_value(entry[1]["title"])

    def unchanged(entry):
        key, saved, history = entry
        assert api("get", id=key) == saved
        assert api("history", id=key) == history

    dialog = page.get_by_role("dialog", name="AI 도우미")
    selection = dialog.get_by_role("radio", name="선택 영역", exact=True)
    whole = dialog.get_by_role("radio", name="전체 문서", exact=True)
    request = button("제안 요청")
    append = button("본문 끝에 추가")

    def open_selection():
        button("✦ AI").click()
        expect(selection).to_be_checked()
        expect(whole).not_to_be_checked()

    def close():
        page.keyboard.press("Escape")
        expect(dialog).to_have_count(0)

    def check_body(expected):
        total = len(mock.calls)
        request.click()
        expect(append).to_be_visible()
        assert len(mock.calls) == total + 1
        sent = json.loads(mock.calls[-1]["messages"][1]["content"])
        model_payload = {"prompt": dialog.get_by_label("AI 요청").input_value(), "body": expected}
        assert sent == model_payload, (model_payload, sent)

    open_doc(markdown)
    field = page.get_by_label("본문", exact=True)
    normalized = saved_text.replace("\r\n", "\n")
    expect(field).to_have_value(normalized)
    button("미리보기").click()
    page.locator("article p").first.evaluate("el=>getSelection().selectAllChildren(el)")
    button("✦ AI").click()
    expect(dialog).to_have_count(0)
    expect(page.get_by_role("alert")).to_contain_text("작성 탭")
    button("작성").click()
    coords = _markdown_range(field, f"{MULTILINGUAL}\n둘째")
    open_selection()
    check_body(f"{MULTILINGUAL}\r\n둘째")
    # After explicitly allowing the whole source, return to the captured selection.
    whole.check()
    check_body(saved_text)
    expect(selection).to_be_checked()
    whole.check()
    page.get_by_role("combobox", name="사용 모델").select_option("review")
    expect(selection).to_be_checked()
    check_body(f"{MULTILINGUAL}\r\n둘째")
    close()
    assert field.evaluate("field => [field.selectionStart, field.selectionEnd]") == coords
    unchanged(markdown)

    _markdown_range(field, " ")
    open_selection()
    expect(dialog.get_by_text("공백만 선택됨")).to_be_visible()
    check_body(" ")
    close()

    field.focus()
    page.keyboard.press("Control+End")
    page.keyboard.insert_text(" 미저장")
    dirty_text = normalized + " 미저장"
    expect(field).to_have_value(dirty_text)
    coords = _markdown_range(field, "미저장")
    before = len(mock.calls)
    field.dispatch_event("compositionstart", {"data": "ㅁ"})
    button("✦ AI").evaluate("button => button.click()")
    expect(dialog).to_have_count(0)
    assert len(mock.calls) == before
    field.dispatch_event("compositionend", {"data": "ㅁ"})

    open_selection()
    mock.hold.clear()
    try:
        request.click()
        expect(button("요청 취소")).to_be_visible()
        for _ in range(100):
            if len(mock.calls) > before:
                break
            page.wait_for_timeout(20)
        assert len(mock.calls) == before + 1
        assert json.loads(mock.calls[-1]["messages"][1]["content"])["body"] == "미저장"
        button("요청 취소").click()
        expect(request).to_be_enabled()
        expect(append).to_have_count(0)
    finally:
        mock.hold.set()
    close()

    def assert_markdown_draft():
        expect(field).to_have_value(dirty_text)
        assert field.evaluate("field => [field.selectionStart, field.selectionEnd]") == coords
        unchanged(markdown)

    assert_markdown_draft()

    def model_error(route):
        if (route.request.post_data_json or {}).get("op") == "assist":
            route.fulfill(status=502, json={"error": "합성 제안 오류"})
        else:
            route.fallback()

    page.route("**/api", model_error)
    try:
        open_selection()
        request.click()
        expect(dialog.get_by_role("alert")).to_have_text("합성 제안 오류")
        expect(append).to_have_count(0)
        close()
    finally:
        page.unroute("**/api", model_error)
    assert len(mock.calls) == before + 1
    assert_markdown_draft()

    field.press("Control+z")
    expect(field).to_have_value(normalized)
    field.press("Control+y")
    expect(field).to_have_value(dirty_text)
    unchanged(markdown)

    page.once("dialog", lambda notice: notice.accept())
    open_doc(rich)
    editor = page.get_by_role("textbox", name="서식 본문")
    expect(editor).to_be_visible()
    merged = "th[rowspan='2'][colspan='2'] p"
    assert _rich_range(editor, merged, merged, prefix="=", suffix="1") == "1+"
    open_selection()
    check_body("1+")
    close()
    expect(editor).to_be_focused(timeout=1000)
    assert page.evaluate("window.getSelection().toString()") == "1+"

    _rich_range(editor, merged, "tbody tr:nth-child(2) td p", prefix="=", suffix="2")
    open_selection()
    check_body("1+1\t행1\n행")
    close()

    editor.locator(":scope > p").first.click()
    page.keyboard.press("End")
    page.keyboard.insert_text(" 미저장")
    expect(editor.locator(":scope > p").first).to_have_text(f"RICH_BEFORE {MULTILINGUAL} 미저장")
    html_before = editor.inner_html()
    selected_text = _rich_range(editor, ":scope > p:first-child", ":scope > p:nth-child(2)",
                                prefix="RICH_BEFORE ", suffix=" RICH_AFTER")
    open_selection()
    check_body(f"{MULTILINGUAL} 미저장\n두 번째")
    close()
    expect(editor).to_be_focused(timeout=1000)
    assert page.evaluate("window.getSelection().toString()") == selected_text
    assert editor.inner_html() == html_before
    editor.press("Control+z")
    expect(editor.locator(":scope > p").first).to_have_text(f"RICH_BEFORE {MULTILINGUAL}")
    editor.press("Control+y")
    expect(editor.locator(":scope > p").first).to_have_text(f"RICH_BEFORE {MULTILINGUAL} 미저장")
    unchanged(rich)
    huge = seed("RICH_LIMIT", {"kind": "rich", "document": {
        "format": "bm.document", "schemaVersion": 1, "blocks": [_paragraph("p", "a" * 499989 + "!!!!!")]}})
    page.reload()
    open_doc(huge)
    expect(editor).to_be_visible()
    editor.press("Control+Home")
    editor.press("Shift+ArrowRight")
    assert page.evaluate("window.getSelection().toString()") == "a"
    open_selection()
    check_body("a")
    append.click()
    expect(dialog.get_by_role("alert")).to_contain_text("추가할 수 없습니다")
    close()
    assert editor.evaluate("el=>el.textContent.length") == 499994
    unchanged(huge)
    print("PASS AI04-02 Markdown CRLF, Unicode, rich multiblock/merged table, draft and history")
    print("PASS AI04-03 synthetic composition guard, in-flight cancel and request error")
