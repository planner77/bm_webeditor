from fixture import *

root, op, event = sys.argv[1:]
root = Path(root)


def kill(point):
    if point == event:
        os.kill(os.getpid(), 9)


recovery = op if op in ('before','after') else None
op = 'rehearsal' if recovery else op
execute(op, root / 'job', root / 'frozen.v0.db' if op == 'prepare' else None,
        root / 'candidate.v1.db' if op == 'rehearsal' else None, kill, recovery=recovery)
