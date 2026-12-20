import unittest
from input_trace import MARKS, covered, summarize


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


if __name__ == '__main__':
    unittest.main()
