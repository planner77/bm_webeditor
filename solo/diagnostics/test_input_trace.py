import unittest
from input_trace import MARKS, covered, startup, summarize


def sample():
    marks = [dict(pid=1, tid=2, ph='I', name='bm-'+key, ts=ts)
             for key, ts in zip(MARKS, [1000, 2000, 5000, 7000, 10000, 20000], strict=True)]
    spans = [dict(pid=1, tid=tid, ph='X', name=name, ts=start, dur=stop-start)
             for tid, name, start, stop in [
                 (2, 'RunTask', 0, 9000), (2, 'RunTask', 12000, 22000),
                 (2, 'Layout', 4000, 6000), (2, 'Paint', 13000, 17000),
                 (2, 'Paint', 14000, 16000), (3, 'Paint', 1000, 20000)]]
    return marks + spans


class Trace(unittest.TestCase):
    def test_union(self):
        events = [(0, 3, 'x'), (1, 2, 'x'), (2, 4, 'x'), (4, 8, 'y'), (6, 10, 'x')]
        self.assertEqual(covered(events, {'x'}, 1, 9), 6)
        self.assertEqual(covered(events, {'x', 'y'}, 1, 9), 8)

    def test_nested_paint_thread_and_boundaries(self):
        row = summarize(sample())
        self.assertEqual(row, dict(marked=19, keyBefore=1, beforeInput=3, handler=2,
                                   toFrame1=3, betweenFrames=10, layoutBefore=1, layoutAfter=1,
                                   style=0, paintCommit=4, rendering=6, task=16, gap1=1, gap2=2))

    def test_invalid_trace(self):
        events = sample()
        for bad in [events[1:], events+[events[0]], events[:6]]:
            with self.assertRaises(AssertionError):
                summarize(bad)
        events[1]['ts'] = 0
        with self.assertRaises(AssertionError):
            summarize(events)
        events[1].update(ts=2000, tid=3)
        with self.assertRaises(AssertionError):
            summarize(events)


class Startup(unittest.TestCase):
    def events(self):
        def event(ts, name, **fields):
            return {'pid':11, 'tid':22, 'ts':ts, 'name':name, 'ph':'I', **fields}
        rows = [event(1000, 'open-start'), event(8000, 'open-title'), event(12000, 'open-frame'),
                event(2200, 'v8.evaluateModule', ph='X', dur=3000),
                event(3000, 'EvaluateScript', ph='X', dur=1000),
                event(7000, 'Layout', ph='X', dur=2000),
                event(8500, 'Paint', ph='X', dur=1500),
                event(8000, 'Paint', ph='X', dur=4000, tid=23)]
        for key, path, start, end in [(1,'/app.js',0,2000), (2,'/api',3500,4000), (3,'/api',4500,6000)]:
            data = dict(requestId=key, url='http://localhost'+path)
            rows.append(event(start, 'ResourceSendRequest', args=dict(data=data)))
            rows.append(event(end, 'ResourceFinish', args=dict(data=dict(requestId=key))))
        return rows

    def test_early_script_nested_eval_and_sequential_reads(self):
        self.assertEqual(startup(self.events()), dict(jsResource=2, jsEval=3, openRequests=2.5,
                                                     afterResponse=2, beforeTitleLayout=1,
                                                     afterTitleRender=2, titleToFrame=4))

    def test_incomplete_startup(self):
        rows = self.events()
        for invalid in (rows[1:], rows[:-1], rows+[rows[0]], rows[:3]+rows[5:]):
            with self.assertRaises(AssertionError):
                startup(invalid)


if __name__ == '__main__':
    unittest.main()
