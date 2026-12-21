"""AI04-04. Browser preparation stages exclude server and model latency."""
import json
import math
import statistics
from playwright.sync_api import expect


def benchmark(page, mock):
    field = page.get_by_label("본문", exact=True)
    field.fill("a" * 50000)
    page.evaluate("""() => {
      const send = window.fetch
      window.fetch = (path, options) => {
        if (path === '/api' && JSON.parse(options.body).op === 'assist') window.sent = performance.now()
        return send(path, options)
      }
    }""")
    rows = {"document": [], "selection": []}
    question = None
    for trial in range(33):
        for mode, size in [("document", 50000), ("selection", 500)]:
            count = len(mock.calls)
            values = page.evaluate("""async size => {
              const field = document.querySelector('textarea[aria-label="본문"]')
              const button = text => [...document.querySelectorAll('button')].find(b => b.textContent === text)
              field.focus()
              field.setSelectionRange(0, size === 500 ? 500 : 0)
              const t0 = performance.now()
              button('✦ AI').click()
              await Promise.resolve()
              const dlg = document.querySelector('dialog[open]')
              void dlg.offsetHeight
              const t1 = performance.now()
              const details = dlg.querySelector(':scope > details')
              details.open = true
              const preview = JSON.parse(details.querySelector('.context').textContent)
              if (preview.body.length !== size) throw Error('preview')
              void details.offsetHeight
              const t2 = performance.now()
              window.sent = null
              button('제안 요청').click()
              if (!window.sent) throw Error('not sent')
              return [t1-t0,t2-t1,window.sent-t2,window.sent-t0]
            }""", size)
            expect(page.get_by_role('button', name='본문 끝에 추가')).to_be_visible()
            expect(page.locator("dialog article")).to_contain_text("제안 완료")
            assert len(mock.calls) == count + 1
            payload = mock.calls[-1]
            assert "tools" not in payload and payload['model'] == 'sample-private-a'
            data = json.loads(payload['messages'][1]['content'])
            question = question or data["prompt"]
            assert data == {"body": "a"*size, "prompt": question}
            wire = len(json.dumps({"messages": payload["messages"]}, ensure_ascii=False, separators=(',', ':')).encode())
            if trial >= 3:
                rows[mode].append([size, wire, wire + 96, *values])
            page.keyboard.press('Escape')
    for name, samples in rows.items():
        assert len(samples) == 30
        result = {}
        for key, col in zip(["body_bytes", "input_bytes", "estimate", "open_ms", "preview_ms", "send_ms", "total_ms"], zip(*samples)):
            result[key] = [round(statistics.median(col), 3), round(sorted(col)[math.ceil(.95 * len(col))-1], 3)]
        print('AI04-04', name, json.dumps(result), 'estimate_sum', sum(row[2] for row in samples), flush=True)
    assert all(a[0] == b[0]*100 and a[1] > b[1] for a,b in zip(*rows.values()))
    print("PASS AI04-04 warmup 3 + 30 pairs, 100% selected, equal mock answers, usage UNKNOWN")
