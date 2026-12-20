"""Supplemental Markdown input and startup trace. Keep the official V12 runner and thresholds unchanged."""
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

# Only synthetic V12 fixtures, isolated contexts. Never persist raw trace events or URLs.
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


# Only the diagnostic tab receives these markers. Observe the first title
# commit, avoiding geometry reads that could trigger synchronous layout.
STARTUP = """(()=>{
  if (location.protocol!=='http:') return
  performance.mark('open-start')
  const observer=new MutationObserver(()=>{
    if(document.querySelector('input.title')?.value!=='V12')return
    observer.disconnect()
    performance.mark('open-title')
    requestAnimationFrame(()=>requestAnimationFrame(()=>performance.mark('open-frame')))
  })
  observer.observe(document,{subtree:true,childList:true,attributes:true})
})()"""


def startup(events, detail=False):
    marks = [e for e in events if e['name'] in {'open-start','open-title','open-frame'}]
    assert len(marks) == 3
    marks.sort(key=lambda e: e['ts'])
    assert [e['name'] for e in marks] == ['open-start','open-title','open-frame']
    first, title, end = [m['ts'] for m in marks]
    threads = {(m['pid'],m['tid']) for m in marks}
    assert len(threads) == 1 and first <= title <= end
    spans = sorted((e['ts'], e['ts']+e['dur'], e['name']) for e in events
                   if (e['pid'], e['tid']) in threads and e['ph']=='X'
                   and e['ts'] < end and e['ts']+e['dur'] > first)
    # The preload scanner may have issued the request before the init script.
    main = [e for e in events if (e['pid'],e['tid']) in threads and e['ts'] <= title]
    starts = {e['args']['data']['requestId']: e for e in main if e['name']=='ResourceSendRequest'}
    finishes = {e['args']['data']['requestId']: e['ts'] for e in main if e['name']=='ResourceFinish'}
    def interval(path):
        selected = {k: e['ts'] for k,e in starts.items() if e['args']['data']['url'].endswith(path)}
        assert selected and all(k in finishes and a <= finishes[k] for k,a in selected.items())
        return min(selected.values()), max(finishes[k] for k in selected)
    script, loaded = interval('/app.js')
    api, response = interval('/api')
    render = {'UpdateLayoutTree','Layout','PrePaint','Paint','Layerize','Commit'}
    # V8 names module execution separately. Durations can overlap resource I/O.
    evaluation = covered(spans, {'EvaluateScript','v8.evaluateModule'}, first, title)
    assert evaluation > 0
    result = dict(jsResource=(loaded-script)/1000, jsEval=evaluation/1000,
                  openRequests=(response-api)/1000, afterResponse=(title-response)/1000,
                  beforeTitleLayout=covered(spans,{'Layout'},first,title)/1000,
                  afterTitleRender=covered(spans,render,title,end)/1000,
                  titleToFrame=(end-title)/1000)
    if detail:
        # Overlapping worker intervals are wall time, not summed CPU time.
        workers = sorted((e['ts'], e['ts']+e['dur'], e['name']) for e in events
                         if e['pid']==marks[0]['pid'] and e['tid']!=marks[0]['tid']
                         and e['ph']=='X' and e['name']=='v8.parseOnBackground')
        result.update(
            backgroundParse=covered(workers, {'v8.parseOnBackground'}, script, title)/1000,
            foregroundCompile=covered(spans, {'v8.compile','v8.compileModule'}, first, title)/1000,
            responseScript=covered(spans, {'FunctionCall','v8.callFunction'}, response, title)/1000,
            titleLayout=covered(spans, {'Layout'}, title, end)/1000,
            titlePaint=covered(spans, {'PrePaint','Paint','Layerize','Commit'}, title, end)/1000)
    return result


def pressure(root=Path('/proc/pressure')):
    # Linux PSI "some" reports cumulative microseconds for the whole VM.
    def total(resource):
        line = next(row for row in (root/resource).read_text().splitlines() if row.startswith('some '))
        return int(next(field[6:] for field in line.split() if field.startswith('total=')))
    return {name: total(name) for name in ('cpu','io','memory')}


def pressure_window(before, after, elapsed):
    assert elapsed > 0 and before.keys()==after.keys()
    assert all(after[k]>=v for k,v in before.items())
    return {'windowMs': elapsed*1000,
            **{k+'PressurePct': (after[k]-v)/10000/elapsed for k,v in before.items()}}


class MarkedBrowser:
    def __init__(self, browser, opening):
        self.opening = opening
        self.browser = browser

    def new_context(self, **options):
        context = self.browser.new_context(**options)
        context.add_init_script(INIT)
        if self.opening:
            context.add_init_script(STARTUP)
        return context


def traced(browser, client, body='S1', opening=False, detail=False):
    session = browser.new_browser_cdp_session()
    done = []
    session.on('Tracing.tracingComplete', done.append)
    try:
        session.send('Tracing.start', {
            'categories': 'toplevel,devtools.timeline,blink.user_timing,v8,disabled-by-default-devtools.timeline',
            'transferMode': 'ReturnAsStream'})
        result = trial(MarkedBrowser(browser, opening), client, BODIES[body], False)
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
        return {**result, **summarize(events), **(startup(events, detail) if opening else {})}
    finally:
        session.detach()


def run(candidate, quick, body='S1', opening=False, detail=False):
    assert re.fullmatch('sha256:[a-f0-9]{64}', candidate)
    assert image_id(candidate) == candidate != image_id(V0)
    images = {'v0': V0, 'candidate': candidate}
    groups = [(key, mode) for mode in ('control', 'trace') for key in images]
    results = {pair: [] for pair in groups}
    with lab() as root, sync_playwright() as pw, ExitStack() as stack:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--disable-gpu'])
        stack.callback(browser.close)
        print('Body', body, 'startup', opening)
        print('Chromium', browser.version, image_id(V0), candidate, flush=True)
        # Separate databases keep list lengths equal in each matched round.
        clients = {pair: stack.enter_context(serve(images[pair[0]], folder(root, '-'.join(pair))))
                   for pair in groups}
        for i in range(1 if quick else WARM+COUNT):
            for pair in (groups if i%2 == 0 else reversed(groups)):
                client = clients[pair]
                if detail:
                    before = pressure()
                    start = monotonic()
                row = (traced(browser, client, body, opening, detail) if pair[1]=='trace'
                       else trial(browser, client, BODIES[body], False))
                if detail:
                    row.update(pressure_window(before, pressure(), monotonic()-start))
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
    parser.add_argument('--body', choices=tuple(BODIES), default='S1')
    parser.add_argument('--startup', action='store_true')
    parser.add_argument('--detail', action='store_true',
                        help='include startup phases and whole-trial Linux PSI counters')
    args = parser.parse_args()
    run(args.candidate, args.quick, args.body, args.startup or args.detail, args.detail)
