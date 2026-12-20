from contextlib import closing
from hashlib import sha256
import json
import os
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import unittest

HERE = Path(__file__).resolve().parent
SOLO = HERE.parents[1]
sys.path.insert(0, str(SOLO / 'migration'))
from engine import execute, oracle, Blocked

DDL = """CREATE TABLE books(
      id INTEGER PRIMARY KEY, parent INTEGER REFERENCES books, rev INTEGER NOT NULL,
      trashed INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE versions(
      id INTEGER REFERENCES books, rev INTEGER, title TEXT NOT NULL, body TEXT NOT NULL,
      tags TEXT NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY(id,rev));
    CREATE TABLE links(
      id INTEGER PRIMARY KEY, rev INTEGER, hash TEXT UNIQUE NOT NULL, expires INTEGER NOT NULL,
      FOREIGN KEY(id,rev) REFERENCES versions(id,rev));"""
M1 = json.loads((HERE.parent / 'codec/originals.json').read_text())
M2 = json.loads((HERE.parent / 'model/m2.json').read_text())['content']['source']
OLD = '\ufeff복귀 e\u0301 🙂\r\n'
CURRENT = '새 본문\r\n'
KEY = 'synthetic-visitor'
BASE = '014dbbeb39188705e3a839318c0a8a945a6ceb79'


def sql(path, statement, args=()):
    with closing(sqlite3.connect(path, isolation_level=None)) as db:
        return db.execute(statement, args).fetchall()


def seed(path, bodies=None, encoding='UTF-8'):
    with closing(sqlite3.connect(path)) as db:
        db.execute(f"PRAGMA encoding='{encoding}'")
        db.executescript(DDL)
        if bodies == []:
            return
        texts = bodies or [OLD, CURRENT]
        db.executemany('INSERT INTO books VALUES(?,?,?,?)',
                       [(1, None, len(texts), 0), (2, 1, 1, 0), (3, None, 1, 1)])
        db.executemany('INSERT INTO versions VALUES(?,?,?,?,?,?)',
                       [(1, i, '원본', text, ' a, b ', 100+i) for i, text in enumerate(texts, 1)] +
                       [(2, 1, '자식', 'child', '', 0), (3, 1, '휴지통', '', '', 1)])
        for i, key, expiry in [(1, KEY, 4102444800000), (2, 'expired', 1)]:
            db.execute('INSERT INTO links VALUES(?,1,?,?)', (i, sha256(key.encode()).hexdigest(), expiry))
        db.commit()


def legacy(root):
    code = subprocess.check_output(['git', 'show', BASE + ':solo/store.mjs'], cwd=SOLO)
    if sha256(code).hexdigest() != '2007724422f9222fe6ef7bb4add4dc9d0f8a44161d3754908c3d8933d5d5ae0e':
        raise ValueError('v0 source drift')
    module = root / 'legacy.mjs'
    module.write_bytes(code)
    return module


def dump(path, tables=('books', 'versions', 'links')):
    with closing(sqlite3.connect(path.as_uri() + '?mode=ro', uri=True)) as db:
        db.text_factory = bytes
        return [db.execute('SELECT * FROM ' + name + ' ORDER BY rowid').fetchall() for name in tables]


ALL = ('books', 'versions', 'links', 'version_content', 'receipts', 'migration_state')


class Case(unittest.TestCase):
    def setUp(self):
        self.mask = os.umask(0o077)
        self.addCleanup(os.umask, self.mask)
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.base = Path(self.temp.name)
        self.reset()

    def reset(self, bodies=None, **kwargs):
        self.root = Path(tempfile.mkdtemp(dir=self.base))
        self.src = self.root / 'frozen.v0.db'
        self.job = self.root / 'job'
        self.stage = self.job / 'stage.db'
        self.backup = self.job / 'backup.db'
        self.target = self.root / 'candidate.v1.db'
        seed(self.src, bodies, **kwargs)

    def run_op(self, op, **kwargs):
        return execute(op, self.job, self.src if op in ('inspect', 'prepare') else None,
                       self.target if op == 'rehearsal' else None, **kwargs)

    def through(self, end='rehearsal'):
        for op in ('prepare', 'migrate', 'verify', 'rehearsal'):
            result = self.run_op(op)
            if op == end:
                return result

    def cli(self, op, success=True, recovery=None, check=None):
        args = [sys.executable, 'migration/cli.py', op, '--job-dir', self.job]
        if op in ('inspect', 'prepare'):
            args.extend(['--source', self.src])
        if op == 'rehearsal':
            args.extend(['--target', self.target])
        if check:
            args.extend(['--check', check])
        if recovery:
            args.extend(['--rollback', recovery])
        p = subprocess.run(args, capture_output=True)
        self.assertEqual(p.stderr, b'')
        self.assertNotIn(str(self.root).encode(), p.stdout)
        self.assertNotIn('원본'.encode(), p.stdout)
        obj = json.loads(p.stdout)
        self.assertEqual(p.returncode, obj['exit'])
        self.assertEqual(p.returncode == 0, success, obj)
        return obj

    def crash(self, op, event):
        p = subprocess.run([sys.executable, HERE / 'worker.py', self.root, op, event])
        self.assertEqual(p.returncode, -9)

    def rejected(self, op):
        start = self.src.read_bytes()
        with self.assertRaises((Blocked, OSError, sqlite3.Error)):
            self.run_op(op)
        self.assertEqual(start, self.src.read_bytes())
        self.assertFalse(self.target.exists())
