"""Only mount test-owned directories. Never pass a pre-existing database path."""
from fixture import *
from files import clean, database
import shutil
import time

V0 = 'ghcr.io/planner77/bm_webeditor-solo@sha256:9e89c43222dfd5b99cd02b9207bc14662588a9c9893451e2bcfd1717761fd1e3'
V1 = 'ghcr.io/planner77/bm_webeditor-solo@sha256:8bea4af95c1f8881c6862ff5aa3cd3ede258e24e28e08d46bfea64beae4aee9e'


def version(path):
    # Reject WAL and sidecars on the host before a single-file bind can hide them.
    clean(path)
    with database(path) as db:
        return db.execute('PRAGMA user_version').fetchone()[0]


def smoke(directory, image, mode):
    path = directory / 'solo.db'
    generation = version(path)
    if (generation, image == V0) != (0, True) and (generation, image == V0) != (1, False):
        raise ValueError('incompatible generation')
    args = ['docker','run','--rm','--pull','never','--network','none','--read-only',
            '--user','1000:1000','--cap-drop','ALL','--security-opt','no-new-privileges',
            '--mount',f'type=bind,source={directory},target=/data',
            '--mount',f'type=bind,source={HERE.parent}/model/r1.json,target=/r1.json,readonly',
            '-i',image,'node','--input-type=module','-',mode,'/data/solo.db','/r1.json']
    subprocess.run(args, input=(HERE/'continuity.mjs').read_bytes(), check=True, timeout=60)


def check(image):
    os.umask(0o077)
    with tempfile.TemporaryDirectory() as directory:
        base = Path(directory)
        root, previous, candidate, rollback = [base / name for name in ('input','previous','candidate','rollback')]
        for path in (root,previous,candidate,rollback):
            path.mkdir()
        src, job, active = root/'frozen.v0.db', root/'job', root/'candidate.v1.db'
        seed(src)
        before = src.read_bytes()
        execute('prepare',job,src)
        execute('migrate',job)
        execute('verify',job)
        def rehearsal(*options):
            subprocess.run([sys.executable,'migration/cli.py','rehearsal','--job-dir',job,
                            '--target',active,*options],stdout=subprocess.PIPE,check=True)
        rehearsal()
        rehearsal('--check','candidate')
        original, new, restored = [p/'solo.db' for p in (previous,candidate,rollback)]
        shutil.copyfile(active,new)
        smoke(candidate,image,'before')
        assert dump(active,ALL) == dump(new,ALL)
        start = time.monotonic()
        rehearsal('--rollback','before')
        rehearsal('--check','before')
        shutil.copyfile(root/'return.v0.db',original)
        smoke(previous,V0,'legacy')
        assert dump(original) == dump(src)
        print('PASS V05-04 isolated 0.1.0',round(time.monotonic()-start,3),original.stat().st_size,flush=True)
        # Only the synthetic candidate is writable. Keep the same inode and
        # never mount the workspace containing the frozen input or backup.
        active.rename(new)
        try:
            smoke(candidate,image,'write')
        finally:
            new.rename(active)
        start = time.monotonic()
        rehearsal('--rollback','after')
        rehearsal('--check','after')
        saved = root / 'archive.v1.db'
        assert dump(root/'archive.v0.db') == dump(src)
        shutil.copyfile(root/'return.v1.db',restored)
        with unittest.TestCase().assertRaises(ValueError):
            smoke(rollback,V0,'legacy')
        shutil.copyfile(candidate/'synthetic.keys',rollback/'synthetic.keys')
        smoke(rollback,V1,'replay')
        assert dump(active,ALL) == dump(saved,ALL) == dump(restored,ALL)
        assert src.read_bytes() == before and dump(original) == dump(src)
        print('PASS V05-05 isolated 0.2.0, receipt replay',round(time.monotonic()-start,3),
              sum(p.stat().st_size for p in (original,saved,restored)),flush=True)


if __name__ == '__main__':
    if not __debug__:
        sys.exit('Python assertions required')
    check(sys.argv[1])
