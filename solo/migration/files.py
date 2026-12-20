"""Linux local files only. Never open a source, backup or published file writable."""
from contextlib import contextmanager, closing
import fcntl
import hashlib
import json
import os
from pathlib import Path
import sqlite3
import stat
import struct
import tempfile


class Blocked(Exception):
    def __init__(self, reason, code=3):
        self.reason, self.code = reason, code


def require(ok, reason='DRIFT', code=3):
    if not ok:
        raise Blocked(reason, code)


def private(path, directory=False):
    info = path.lstat()
    require(path.resolve(strict=True) == path and info.st_uid == os.getuid(), 'PATH', 2)
    if directory:
        require(stat.S_ISDIR(info.st_mode) and stat.S_IMODE(info.st_mode) == 0o700, 'DIRECTORY', 2)
    else:
        require(stat.S_ISREG(info.st_mode) and info.st_nlink == 1 and
                stat.S_IMODE(info.st_mode) in (0o400, 0o600), 'FILE', 2)
    return [info.st_dev, info.st_ino]


def adjacent(path):
    return [Path(str(path) + suffix) for suffix in ('-journal', '-wal', '-shm')]


def absent(path):
    require(not any(os.path.lexists(f) for f in [path, *adjacent(path)]), 'EXISTS', 4)


def clean(path, recover=False):
    identity = private(path)
    for side in adjacent(path):
        if os.path.lexists(side):
            require(recover and side == adjacent(path)[0], 'SIDECAR', 4)
            private(side)
    with path.open('rb') as f:
        header = f.read(20)
        require(header[:16] == b'SQLite format 3\0' and header[18:] == bytes([1, 1]), 'HEADER', 2)
    return identity


def fingerprint(path):
    identity = clean(path)
    with path.open('rb') as f:
        s = os.fstat(f.fileno())
        return [*identity, s.st_size, s.st_mtime_ns, s.st_ctime_ns,
                hashlib.file_digest(f, 'sha256').hexdigest()]


def canonical(data):
    return json.dumps(data, sort_keys=True, separators=(',', ':')).encode()


def digest(data):
    return hashlib.sha256(data).hexdigest()


@contextmanager
def database(path, write=False):
    with closing(sqlite3.connect(path.as_uri() + ('?mode=rw' if write else '?mode=ro'),
                                 uri=True, isolation_level=None, timeout=0)) as db:
        db.execute('PRAGMA trusted_schema=OFF')
        db.execute('PRAGMA foreign_keys=ON')
        if write:
            db.execute('PRAGMA synchronous=FULL')
            require(db.execute('PRAGMA journal_mode').fetchone() == ('delete',), 'JOURNAL')
        else:
            db.execute('BEGIN')
            db.execute('SELECT count(*) FROM sqlite_schema').fetchone()
        yield db


@contextmanager
def frozen(path, expected=None):
    # Linux OFD read lock on SQLite's rollback-mode RESERVED byte. Unlike
    # process locks it survives closing other descriptors in this process.
    identity = clean(path)
    with path.open('rb') as handle:
        require(os.uname().sysname == 'Linux' and os.uname().machine == 'x86_64', 'PLATFORM', 2)
        # Linux x86_64 UAPI. Some Python distributions omit the constant.
        fcntl.fcntl(handle, getattr(fcntl, 'F_OFD_SETLK', 37),
                    struct.pack('hhqqi', fcntl.F_RDLCK, os.SEEK_SET, 0x40000001, 1, 0))
        start = fingerprint(path)
        require(identity == start[:2] and (expected is None or start == expected))
        with database(path) as db:
            yield db, start
        require(fingerprint(path) == start)


def sync(path):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def withdraw(target, identity):
    # If a later step fails never unlink a competing publisher's file.
    if os.path.lexists(target) and os.path.samestat(identity, target.lstat()):
        target.unlink()
        sync(target.parent)


def publish(tmp, target, rollback=None):
    absent(target)
    sync(tmp)
    identity = tmp.lstat()
    os.link(tmp, target)
    if rollback is not None:
        rollback.callback(withdraw, target, identity)
    try:
        tmp.unlink()
        sync(target.parent)
    except BaseException:
        if rollback is None:
            withdraw(target, identity)
        raise


def record(target, data, rollback):
    with tempfile.TemporaryDirectory(prefix='.record-', dir=target.parent) as name:
        tmp = Path(name) / 'record'
        with tmp.open('xb') as f:
            f.write(canonical(data))
        publish(tmp, target, rollback)


@contextmanager
def snapshot(db, target, rollback=None):
    absent(target)
    with tempfile.TemporaryDirectory(prefix='.copy-', dir=target.parent) as name:
        tmp = Path(name) / 'copy.db'
        tmp.touch(mode=0o600, exist_ok=False)
        with database(tmp, True) as out:
            db.backup(out)
        yield tmp
        clean(tmp)
        publish(tmp, target, rollback)


def manifest(db):
    # Table and field names, storage class, NULL and exact length-delimited bytes.
    h = hashlib.sha256()

    def frame(data):
        h.update(len(data).to_bytes(8, 'big'))
        h.update(data)

    for table, key in [('books', 'id'), ('versions', 'id,rev'), ('links', 'id')]:
        frame(table.encode())
        names = [c[0] for c in db.execute(f'SELECT * FROM {table} LIMIT 0').description]
        expr = ','.join(f'typeof({n}),CAST({n} AS BLOB)' for n in names)
        for row in db.execute(f'SELECT {expr} FROM {table} ORDER BY {key}'):
            for i, name in enumerate(names):
                frame(name.encode())
                frame(row[i*2].encode())
                frame(row[i*2+1] or b'')
    return h.hexdigest()
