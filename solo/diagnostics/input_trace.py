"""Supplemental S1 trace. Keep the official V12 runner and thresholds unchanged."""
import argparse
import json
import os
import re
import sys
from contextlib import ExitStack
from pathlib import Path
from time import monotonic, sleep

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tests/integration'))
from lab import V0, folder, image_id, lab, serve
from perf import BODIES, COUNT, WARM, stats, trial

# Only synthetic S1, isolated contexts. Never persist raw trace events or URLs.
MARKS = ('keydown', 'beforeinput', 'input', 'handled', 'frame1', 'frame2')
INIT = """(()=>{
  const mark = name => performance.mark('bm-'+name)
  for (const type of ['keydown','beforeinput','input'])
    document.addEventListener(type,()=>{
      mark(type)
      if(type==='keydown')requestAnimationFrame(()=>{
        mark('frame1')
        requestAnimationFrame(()=>mark('frame2'))
      })
    },{capture:true,once:true})
  window.addEventListener('input',()=>mark('handled'),{once:true})
})()"""


def covered(events, names, start, end):
    """Union of clipped Chromium X events, in microseconds, on one thread."""
    cursor = start
    total = 0
    for ts, stop, name in events:
        if ts >= end:
            break
        if name in names and stop > cursor:
            total += min(stop, end) - max(cursor, ts)
            cursor = min(stop, end)
    return total


def summarize(events):
    marks = {}
    for event in events:
        name = event['name']
        if name.startswith('bm-') and name[3:] in MARKS:
            assert name[3:] not in marks, 'duplicate marker'
            marks[name[3:]] = event
    assert set(marks) == set(MARKS), 'missing marker'
    threads = {(e['pid'], e['tid']) for e in marks.values()}
    assert len(threads) == 1
    points = [marks[k]['ts'] for k in MARKS]
    assert points == sorted(points)
    start, before, entered, handled, first, end = points
    spans = sorted((e['ts'], e['ts']+e['dur'], e['name']) for e in events
                   if (e['pid'], e['tid']) in threads and e['ph']=='X'
                   and e['ts'] < end and e['ts']+e['dur'] > start)
    tasks = {'RunTask'}
    assert covered(spans, tasks, start, end) > 0
    paint = {'PrePaint', 'Paint', 'Layerize', 'Commit'}
    render = paint | {'Layout', 'UpdateLayoutTree'}
    values = dict(
        marked=end-start, keyBefore=before-start, beforeInput=entered-before,
        handler=handled-entered, toFrame1=first-handled, betweenFrames=end-first,
        layoutBefore=covered(spans, {'Layout'}, start, entered),
        layoutAfter=covered(spans, {'Layout'}, entered, end),
        style=covered(spans, {'UpdateLayoutTree'}, start, end),
        paintCommit=covered(spans, paint, start, end),
        rendering=covered(spans, render, start, end),
        task=covered(spans, tasks, start, end),
        gap1=first-start-covered(spans, tasks, start, first),
        gap2=end-first-covered(spans, tasks, first, end))
    return {k: v/1000 for k, v in values.items()}


class MarkedBrowser:
    def __init__(self, browser):
        self.browser = browser

    def new_context(self, **options):
        context = self.browser.new_context(**options)
        context.add_init_script(INIT)
        return context


def traced(browser, client):
    session = browser.new_browser_cdp_session()
    done = []
    session.on('Tracing.tracingComplete', done.append)
    try:
        session.send('Tracing.start', {
            'categories': 'toplevel,devtools.timeline,blink.user_timing,v8,disabled-by-default-devtools.timeline',
            'transferMode': 'ReturnAsStream'})
        result = trial(MarkedBrowser(browser), client, BODIES['S1'], False)
        session.send('Tracing.end')
        deadline = monotonic()+20
        while not done:
            assert monotonic() < deadline, 'trace timed out'
            sleep(.02)
            session.send('Browser.getVersion')  # pump sync Playwright events
        assert not done[0].get('dataLossOccurred')
        handle = {'handle': done[0]['stream']}
        chunks = []
        try:
            while True:
                chunk = session.send('IO.read', handle)
                assert not chunk.get('base64Encoded')
                chunks.append(chunk['data'])
                if chunk['eof']:
                    break
        finally:
            session.send('IO.close', handle)
        events = json.loads(''.join(chunks))['traceEvents']
        return {**result, **summarize(events)}
    finally:
        session.detach()


def run(candidate, quick):
    assert re.fullmatch('sha256:[a-f0-9]{64}', candidate)
    assert image_id(candidate) == candidate != image_id(V0)
    images = {'v0': V0, 'candidate': candidate}
    groups = [(key, mode) for mode in ('control', 'trace') for key in images]
    results = {pair: [] for pair in groups}
    with lab() as root, sync_playwright() as pw, ExitStack() as stack:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--disable-gpu'])
        stack.callback(browser.close)
        print('Chromium', browser.version, image_id(V0), candidate, flush=True)
        # Separate databases keep list lengths equal in each matched round.
        clients = {pair: stack.enter_context(serve(images[pair[0]], folder(root, '-'.join(pair))))
                   for pair in groups}
        for i in range(1 if quick else WARM+COUNT):
            for pair in (groups if i%2 == 0 else reversed(groups)):
                client = clients[pair]
                row = (traced(browser, client) if pair[1]=='trace'
                       else trial(browser, client, BODIES['S1'], False))
                results[pair].append(row)
            print('round', i+1, flush=True)
        for pair, rows in results.items():
            if quick:
                print('QUICK', *pair, rows[0])
            else:
                stats('-'.join(pair), rows)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('candidate', help='verified local Solo image ID, sha256:…')
    parser.add_argument('--quick', action='store_true')
    args = parser.parse_args()
    run(args.candidate, args.quick)
