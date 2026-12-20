"""Offline v0 backfill. A batch and its cursor have one SQLite commit."""
from contextlib import contextmanager, ExitStack, closing
import fcntl
import json
import os
from pathlib import Path
import secrets
import shutil
import sqlite3
import subprocess
import time

from files import (Blocked, canonical, clean, database, digest, fingerprint,
                   frozen, manifest, private, record, require, snapshot, sync)

HERE = Path(__file__).resolve().parent
LIMIT = 100
BYTES = 8 * 1024 * 1024
OPS = ('inspect', 'prepare', 'migrate', 'resume', 'verify', 'rehearsal')


def tools():
    files = [HERE / name for name in ('cli.py', 'engine.py', 'files.py', 'oracle.mjs')]
    files += [HERE.parent / name for name in ('schema.mjs', 'protocol.mjs', 'content.mjs', 'extensions.mjs',
                                              'package-lock.json', 'dist/codec.mjs')]
    return {p.name: digest(p.read_bytes()) for p in files}


def oracle(source, at, copy=None, **expected):
    args = dict(source=str(source), at=at, copy=str(copy) if copy else None, **expected)
    proc = subprocess.run(['node', str(HERE / 'oracle.mjs')], input=canonical(args),
                          stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    require(proc.stdout, 'ORACLE', 5)
    report = json.loads(proc.stdout)
    require(proc.returncode == 0, report.get('error', 'ORACLE'), 5)
    return report


@contextmanager
def transaction(db):
    db.execute('BEGIN IMMEDIATE')
    try:
        yield
        db.execute('COMMIT')
    finally:
        if db.in_transaction:
            db.execute('ROLLBACK')


def layout(db):
    return db.execute('SELECT type,name,tbl_name,sql FROM sqlite_schema ORDER BY name').fetchall()


def stage_check(db, job, tool, tables):
    with closing(sqlite3.connect(':memory:')) as ref:
        for sql in tables:
            ref.execute(sql)
        require(layout(ref) == layout(db), 'SCHEMA')
    for pragma, expected in [('encoding', [('UTF-8',)]), ('user_version', [(1,)]),
                             ('integrity_check', [('ok',)]), ('foreign_key_check', [])]:
        require(db.execute('PRAGMA ' + pragma).fetchall() == expected, 'INTEGRITY')
    require(manifest(db) == job['manifest'], 'ORIGINALS')
    require(not db.execute('SELECT 1 FROM receipts').fetchone(), 'RECEIPT')
    rows = db.execute('SELECT * FROM migration_state').fetchall()
    require(len(rows) == 1, 'MARKER')
    name, source, version, i, r, phase = rows[0]
    require((name, source, version) == ('solo', job['manifest'], tool) and
            phase in ('copying', 'verified'), 'MARKER')
    cursor = (i, r)
    seen = (None, None)
    originals = db.execute('SELECT id,rev,CAST(body AS BLOB) FROM versions ORDER BY id,rev')
    for row in db.execute('SELECT * FROM version_content ORDER BY id,rev'):
        original = next(originals, None)
        require(original is not None, 'EXTRA')
        a, b, body = original
        require(row == (a, b, 'markdown', None, None, digest(body), None, None), 'PREFIX')
        seen = (a, b)
    require(cursor == seen, 'CURSOR')
    complete = next(originals, None) is None
    require(complete or phase == 'copying', 'INCOMPLETE')
    return phase, cursor, complete


def batch(db, cursor):
    rows, size = [], 0
    for i, r, body in db.execute('''SELECT id,rev,CAST(body AS BLOB) FROM versions
            WHERE (id,rev)>(?,?) ORDER BY id,rev LIMIT ?''', (*cursor, LIMIT)):
        if rows and size + len(body) > BYTES:
            break
        rows.append((i, r, digest(body)))
        size += len(body)
    if rows:
        db.executemany("INSERT INTO version_content VALUES(?,?,'markdown',NULL,NULL,?,NULL,NULL)", rows)
        db.execute("UPDATE migration_state SET last_id=?,last_rev=?", rows[-1][:2])
    return rows


def prepare(root, jobdir, db, job, tables, event, rollback):
    jobdir.mkdir(mode=0o700)
    sync(root)
    job['directory'] = private(jobdir, True)
    backup, stage = jobdir / 'backup.db', jobdir / 'stage.db'
    with snapshot(db, backup) as tmp:
        oracle(root / 'frozen.v0.db', job['at'], tmp)
        event('before-backup')
    event('after-backup')
    with frozen(backup) as (copy, job['backup']):
        require(manifest(copy) == job['manifest'])
        with snapshot(copy, stage) as tmp:
            job['stage'] = private(tmp)
            tool = '41.' + digest(canonical(job))
            with database(tmp, True) as out, transaction(out):
                for sql in tables[3:]:
                    out.execute(sql)
                out.execute('PRAGMA user_version=1')
                out.execute("INSERT INTO migration_state VALUES('solo',?,?,NULL,NULL,'copying')",
                            (job['manifest'], tool))
                stage_check(out, job, tool, tables)
            event('before-stage')
    event('after-stage')
    require(fingerprint(root / 'frozen.v0.db') == job['source'] and tools() == job['tools'])
    record(jobdir / 'job.json', job, rollback)


def output_set(root, mode):
    names = {'candidate': [], 'before': ['return.v0.db'],
             'after': ['archive.v0.db', 'archive.v1.db', 'return.v1.db']}
    return {name: fingerprint(root / name) for name in ['candidate.v1.db', *names[mode]]}


def check_output(mode, root, jobdir, job, tool):
    proof = jobdir / (mode + '.json')
    private(proof)
    pins = output_set(root, mode)
    require(proof.read_bytes() == canonical(dict(tool=tool, files=pins)), 'OUTPUT')
    source, candidate = root / 'frozen.v0.db', root / 'candidate.v1.db'
    expected = dict(manifest=job['manifest'], tool=tool)
    with ExitStack() as locks:
        for name, pin in pins.items():
            locks.enter_context(frozen(root / name, pin))
        if mode != 'after':
            oracle(source, job['at'], candidate, phase='active', **expected)
        for name in pins:
            if name.endswith('.v0.db'):
                oracle(source, job['at'], root / name)
            elif name != candidate.name:
                oracle(source, job['at'], root / name, changed=str(candidate), **expected)


def return_copy(mode, root, jobdir, job, tool, rollback, event):
    candidate = root / 'candidate.v1.db'
    receipt = jobdir / 'candidate.json'
    private(receipt)
    evidence = json.loads(receipt.read_bytes())
    require(evidence['tool'] == tool, 'CANDIDATE')
    original = evidence['files'][candidate.name]
    source = root / 'frozen.v0.db'
    expected = dict(manifest=job['manifest'], tool=tool)
    fallback = root / ('return.v0.db' if mode == 'before' else 'archive.v0.db')
    # Requiring a stopped, unchanged file also catches write-then-revert operations.
    with frozen(candidate) as (active, pin):
        require(original[:2] == pin[:2], 'CANDIDATE')
        if mode == 'before':
            require(pin == original, 'WRITES')
            oracle(source, job['at'], candidate, phase='active', **expected)
        with database(jobdir / 'backup.db') as backup, snapshot(backup, fallback, rollback) as tmp:
            oracle(source, job['at'], tmp)
        event('after-fallback')
        result = {}
        if mode == 'after':
            saved = root / 'archive.v1.db'
            with snapshot(active, saved, rollback) as tmp:
                oracle(source, job['at'], tmp, changed=str(candidate), **expected)
            with frozen(saved) as (latest, _), snapshot(latest, root / 'return.v1.db', rollback) as tmp:
                report = oracle(source, job['at'], tmp, changed=str(candidate), **expected)
                result = dict(currentVersions=report['currentVersions'], receipts=report['receipts'])
        event('after-return')
        record(jobdir / (mode + '.json'), dict(tool=tool, files=output_set(root, mode)), rollback)
    return result


def advance(op, root, jobdir, job, tables, event, rollback):
    source, backup, stage = root / 'frozen.v0.db', jobdir / 'backup.db', jobdir / 'stage.db'
    tool = '41.' + digest(canonical(job))
    proof = jobdir / 'verified.json'
    sealed = os.path.lexists(proof)
    require(clean(stage, recover=not sealed) == job['stage'])
    if sealed:
        private(proof)
        require(proof.read_bytes() == canonical(fingerprint(stage)), 'SEAL')
    counts = dict(inserted=0, batches=0)

    def unchanged():
        require(private(jobdir, True) == job['directory'] and private(stage) == job['stage'])
        require((jobdir / 'job.json').read_bytes() == canonical(job) and tools() == job['tools'])
        require(fingerprint(source) == job['source'] and fingerprint(backup) == job['backup'])

    def compare(path, phase):
        oracle(source, job['at'], path, phase=phase, manifest=job['manifest'], tool=tool)

    with database(stage, True) as db:
        version = db.execute('PRAGMA data_version').fetchone()
        with transaction(db):
            phase, cursor, complete = stage_check(db, job, tool, tables)
            require((phase == 'verified') == sealed or (not sealed and op == 'verify'), 'SEAL')
        if op in ('resume', 'migrate') and not complete:
            cursor = cursor if cursor[0] is not None else (0, 0)
            while True:
                with transaction(db):
                    require(db.execute('PRAGMA data_version').fetchone() == version, 'WRITER')
                    rows = batch(db, cursor)
                    if not rows:
                        break
                    cursor = rows[-1][:2]
                    event('before-commit')
                event('after-commit')
                counts['batches'] += 1
                counts['inserted'] += len(rows)
        with transaction(db):
            require(db.execute('PRAGMA data_version').fetchone() == version, 'WRITER')
            unchanged()
            if op in ('verify', 'rehearsal') or phase == 'verified':
                compare(stage, phase)
            if op == 'verify' and phase == 'copying':
                db.execute("UPDATE migration_state SET phase='verified'")
                phase = 'verified'
                event('before-verified')
            elif op.startswith('check-'):
                require(phase == 'verified', 'UNVERIFIED')
                check_output(op[6:], root, jobdir, job, tool)
                phase = op
            elif op in ('before', 'after'):
                require(phase == 'verified', 'UNVERIFIED')
                counts.update(return_copy(op, root, jobdir, job, tool, rollback, event))
                phase = 'return-v0' if op == 'before' else 'return-v1'
            elif op == 'rehearsal':
                require(phase == 'verified', 'UNVERIFIED')
                # The writer reservation stays with db while a separate reader backs up.
                with database(stage) as reader, snapshot(reader, root / 'candidate.v1.db', rollback) as tmp:
                    with database(tmp, True) as out, transaction(out):
                        out.execute("UPDATE migration_state SET phase='active'")
                    event('before-publish')
                    compare(tmp, 'active')
                    unchanged()
                event('after-publish')
                candidate = root / 'candidate.v1.db'
                with frozen(candidate) as (_, pin):
                    compare(candidate, 'active')
                    record(jobdir / 'candidate.json', dict(tool=tool, files={candidate.name: pin}), rollback)
            unchanged()
        if op == 'verify':
            event('after-verified')
    if op == 'verify' and not sealed:
        with frozen(stage) as (_, pin):
            compare(stage, 'verified')
            record(proof, pin, rollback)
    if op in ('before', 'after', 'rehearsal'):
        check_output('candidate' if op == 'rehearsal' else op, root, jobdir, job, tool)
    if sealed:
        require(proof.read_bytes() == canonical(fingerprint(stage)), 'SEAL')
    sync(jobdir)
    return dict(phase='candidate' if op == 'rehearsal' else phase, **counts)


def execute(op, jobdir, source=None, target=None, event=lambda _: None, recovery=None, check=None):
    require(op in OPS, 'OPERATION', 2)
    jobdir = Path(jobdir).absolute()
    root = jobdir.parent
    private(root, True)
    require(jobdir.name == 'job' and not {'.env', 'solo.db', 'compose.yaml'} &
            set(os.listdir(root)), 'WORKSPACE', 2)
    initial = op in ('inspect', 'prepare')
    path = root / 'frozen.v0.db'
    require((Path(source).absolute() if source else None) == (path if initial else None), 'SOURCE', 2)
    require((Path(target).absolute() if target else None) ==
            (root / 'candidate.v1.db' if op == 'rehearsal' else None), 'TARGET', 2)
    if check is not None:
        require(op == 'rehearsal' and check in ('candidate','before','after'), 'ARGUMENT', 2)
        op = 'check-' + check
    if recovery is not None:
        require(op == 'rehearsal' and recovery in ('before','after'), 'ARGUMENT', 2)
        op = recovery
    # A kernel-owned lock, no stale PID files and no takeover timeout.
    fd = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        with ExitStack() as rollback:
            result = locked(op, root, jobdir, path, initial, event, rollback, fd)
            rollback.pop_all()
            return result
    finally:
        os.close(fd)


def locked(op, root, jobdir, path, initial, event, rollback, fd):
    fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
    if initial:
        require(set(os.listdir(root)) == {path.name}, 'WORKSPACE', 2)
        job = dict(id=secrets.token_hex(16), root=str(root), at=time.time_ns()//1000000,
                   tools=tools(), batch=[LIMIT, BYTES], sqlite=sqlite3.sqlite_version)
    else:
        identity = private(jobdir, True)
        private(jobdir / 'job.json')
        job = json.loads((jobdir / 'job.json').read_bytes())
        require(identity == job['directory'] and job['root'] == str(root) and
                job['batch'] == [LIMIT, BYTES] and job['tools'] == tools() and
                job['sqlite'] == sqlite3.sqlite_version)
    with frozen(path, None if initial else job['source']) as (db, pin):
        report = oracle(path, job['at'], classify=initial)
        tables, node = report.pop('tables'), report.pop('node')
        schema = digest(canonical(tables))
        available = shutil.disk_usage(root).free
        required = 6*pin[2] + 1024*report['versions'] + 16*1024**2
        report.update(available=available, required=required, sourceBytes=pin[2], at=job['at'])
        logical = manifest(db)
        if initial:
            job.update(source=pin, manifest=logical, node=node, schema=schema, stats=report)
            if op == 'prepare':
                require(available >= required, 'SPACE', 4)
                prepare(root, jobdir, db, job, tables, event, rollback)
            report.update(phase='inspected' if op == 'inspect' else 'copying')
        else:
            require(job['manifest'] == logical and job['node'] == node and job['schema'] == schema)
            report['reasons'] = job['stats']['reasons']
            with frozen(jobdir / 'backup.db', job['backup']) as (backup, _):
                require(manifest(backup) == logical)
                report.update(advance(op, root, jobdir, job, tables, event, rollback))
        report.update(retained=report['versions'], activeLinks=report['links']-report['expired'],
                      past=report['versions']-report['books'])
        return report
