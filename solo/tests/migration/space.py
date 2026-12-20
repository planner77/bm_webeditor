"""Execute only inside a new user/mount namespace, with a private tmpfs."""
from fixture import *
import errno

if not __debug__ or os.getuid() != 0 or Path('/proc/self/uid_map').read_text().split()[-1] != '1':
    raise RuntimeError('run under unshare -Urnm only')
os.umask(0o077)
with tempfile.TemporaryDirectory() as directory:
    root = Path(directory)
    subprocess.run(['mount','-t','tmpfs','-o','mode=0700,size=24m','tmpfs',root],check=True)
    try:
        path = root / 'frozen.v0.db'
        seed(path, ['x'] * 250)
        job = root / 'job'
        before = path.read_bytes()
        filler = root / 'filler'
        def fill():
            with filler.open('xb', buffering=0) as f:
                try:
                    while True:
                        f.write(bytes(4096))
                except OSError as e:
                    assert e.errno == errno.ENOSPC
        def exhaust(point):
            if point == 'after-backup':
                fill()
        try:
            execute('prepare',job,path,event=exhaust)
        except sqlite3.OperationalError as exc:
            assert exc.sqlite_errorcode == sqlite3.SQLITE_FULL
        else:
            raise AssertionError('no SQLITE_FULL')
        assert path.read_bytes() == before and dump(job/'backup.db') == dump(path)
        assert not (job/'stage.db').exists()
        filler.unlink()
        import shutil
        shutil.rmtree(job)
        execute('prepare',job,path)
        fill()
        try:
            execute('migrate',job)
        except sqlite3.OperationalError as exc:
            assert exc.sqlite_errorcode == sqlite3.SQLITE_FULL
        else:
            raise AssertionError('no SQLITE_FULL')
        filler.unlink()
        assert execute('resume',job)['inserted'] == 252
        execute('verify',job)
        assert path.read_bytes() == before
        print('PASS tmpfs ENOSPC, SQLite FULL prepare + batch, resume 252')
    finally:
        subprocess.run(['umount',root],check=True)
