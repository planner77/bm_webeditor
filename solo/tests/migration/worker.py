from fixture import *

root, op, event = sys.argv[1:]
root = Path(root)


def kill(point):
    if point == event:
        os.kill(os.getpid(), 9)


execute(op, root / 'job', root / 'frozen.v0.db' if op == 'prepare' else None,
        root / 'candidate.v1.db' if op == 'rehearsal' else None, kill)
