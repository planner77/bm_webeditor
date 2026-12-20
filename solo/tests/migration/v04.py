from fixture import *
import shutil


class V04(Case):
    def test_01_empty_and_tree_cli(self):
        for bodies in ([], None):
            self.reset(bodies)
            raw = self.src.read_bytes()
            report = self.cli('inspect')
            self.assertEqual([report[k] for k in ('books', 'versions', 'trash', 'links', 'expired')],
                             [0]*5 if bodies == [] else [3, 4, 1, 2, 1])
            self.assertEqual(list(self.root.iterdir()), [self.src])
            for op in ('prepare', 'migrate', 'resume', 'verify', 'rehearsal'):
                self.cli(op)
            self.assertEqual(self.src.read_bytes(), raw)
            files = [self.src, self.backup, self.stage, self.target]
            self.assertEqual(len({f.stat().st_ino for f in files}), 4)
            for f in files:
                self.assertEqual(f.stat().st_mode & 0o777, 0o600)
                self.assertEqual(dump(f), dump(self.src))
            self.assertEqual(self.job.stat().st_mode & 0o777, 0o700)
            self.assertEqual({f.name for f in self.job.iterdir()}, {'stage.db','backup.db','job.json','verified.json','candidate.json'})

    def test_02_originals_and_real_v0_api(self):
        texts = M1 + [M2, '🙂'*250000, 'a[^1]\n\n[^1]: note']
        self.reset(texts)
        result = self.through()
        self.assertEqual(sum(result['reasons'].values()), len(texts)+2)
        self.assertIn('HTML', result['reasons'])
        self.assertIn('FOOTNOTE', result['reasons'])
        self.assertEqual(dump(self.src), dump(self.target))
        self.assertEqual(sql(self.target, 'SELECT kind,count(*) FROM version_content GROUP BY kind'),
                         [('markdown', len(texts)+2)])
        self.assertEqual(sql(self.target, 'SELECT * FROM receipts'), [])
        for overflow in (False, True):
            self.reset()
            self.src.unlink()
            subprocess.run(['node','--input-type=module','-e',"""
                const db=(await import(process.argv[1])).library(process.argv[2])
                const tags=process.argv[3]==='True'?Array.from({length:150},(_,i)=>i).join(','):''
                db.run('create',{title:'v0',body:'café',parent:null,tags})
                db.close()
            """,legacy(self.base),self.src,str(overflow)],check=True)
            if overflow:
                self.assertGreater(sql(self.src, 'SELECT length(tags) FROM versions')[0][0], 500)
                self.assertEqual(self.cli('inspect', False)['error'], 'TAGS')
                self.rejected('prepare')
            else:
                self.through()
                self.assertEqual(dump(self.src), dump(self.target))

    def test_03_reject_corrupt_v0(self):
        for stmt in [
            'UPDATE versions SET id=NULL WHERE id=3', 'UPDATE versions SET rev=NULL WHERE id=3',
            'UPDATE books SET parent=2 WHERE id=1', 'UPDATE books SET parent=3 WHERE id=2',
            'UPDATE books SET parent=1 WHERE id=3', 'UPDATE books SET parent=99 WHERE id=2',
            'UPDATE books SET rev=3 WHERE id=1','UPDATE books SET rev=1 WHERE id=1',
            'UPDATE versions SET rev=3 WHERE id=1 AND rev=2','UPDATE versions SET id=5 WHERE id=3',
            'UPDATE links SET rev=NULL','UPDATE links SET rev=7','UPDATE links SET id=3 WHERE id=2',
            "UPDATE links SET hash='z' WHERE id=1", "UPDATE links SET expires='x'",
            "UPDATE versions SET body=CAST(X'FF' AS TEXT)", "UPDATE versions SET title=X'41'",
            "UPDATE versions SET tags='x'||char(0)||'a'", 'UPDATE versions SET updated=3.5',
            'UPDATE versions SET updated=9007199254740992','UPDATE links SET expires=9223372036854775807',
            'CREATE TRIGGER bad AFTER UPDATE ON books BEGIN DELETE FROM links; END',
            'CREATE VIEW leak AS SELECT * FROM books','ALTER TABLE books ADD COLUMN extra',
            'PRAGMA user_version=1', 'UPDATE versions SET body=printf(\'%0500001d\',0)']:
            with self.subTest(stmt=stmt):
                self.reset()
                sql(self.src, stmt)
                self.rejected('prepare')
                self.assertFalse(self.job.exists())
        self.reset([], encoding='UTF-16')
        self.rejected('inspect')
        self.reset()
        sql(self.src, 'DELETE FROM versions WHERE id=1 AND rev=2')
        sql(self.src, "INSERT INTO versions VALUES (1,3,'g','','',0)")
        sql(self.src, 'UPDATE books SET rev=3 WHERE id=1')
        self.assertEqual(self.cli('inspect',False)['error'],'GAP')

    def test_04_atomic(self):
        texts = ['x']*102
        self.reset(texts)
        self.assertEqual(self.through('migrate')['batches'], 2)
        expected = dump(self.stage, ALL[:-1])
        for event, count in [('before-commit',0), ('after-commit',100)]:
            self.reset(texts)
            self.run_op('prepare')
            self.crash('migrate', event)
            self.assertEqual(sql(self.stage, 'SELECT count(*) FROM version_content')[0][0], count)
            self.assertEqual(sql(self.stage, 'SELECT last_id,last_rev FROM migration_state'),
                             [(1,100)] if count else [(None,None)])
            self.assertEqual(self.run_op('resume')['inserted'], 104-count)
            self.run_op('verify')
            self.assertEqual(dump(self.stage, ALL[:-1]), expected)
        # Exactly 8 MiB and one extra byte, all legal UTF-16 lengths.
        self.reset(['a'*500000]*16+['b'*(8388608-8000000), 'c'])
        self.run_op('prepare')
        self.crash('migrate','after-commit')
        self.assertEqual(sql(self.stage, 'SELECT last_rev FROM migration_state'), [(17,)])
        self.assertEqual(self.run_op('resume')['inserted'], 3)
        self.run_op('verify')

    def test_05_idempotent_and_corrupt_stage(self):
        self.through('migrate')
        for op in ('migrate','resume','verify','resume','verify'):
            self.assertEqual(self.run_op(op)['inserted'], 0)
        for stmt in [
            "UPDATE migration_state SET source_manifest='other'", "UPDATE migration_state SET name='bad'",
            "UPDATE migration_state SET tool_version='other'", 'UPDATE migration_state SET last_rev=2',
            'UPDATE migration_state SET last_id=2', 'DELETE FROM version_content WHERE id=1',
            "UPDATE version_content SET body_sha256=printf('%064d',1)",
            "INSERT INTO version_content VALUES(9,1,'markdown',NULL,NULL,printf('%064d',0),NULL,NULL)",
            "INSERT INTO receipts VALUES('solo','x',printf('%064d',1),1,1,printf('%064d',2))",
            "UPDATE migration_state SET phase='active'", 'CREATE INDEX extra ON versions(body)']:
            with self.subTest(stmt=stmt):
                self.reset()
                self.through('migrate')
                sql(self.stage, stmt)
                self.rejected('resume')
        self.reset()
        self.run_op('prepare')
        self.rejected('verify')
        self.rejected('rehearsal')

    def test_06_oracle_mutations(self):
        self.through('verify')
        _, manifest, tool, *_ = sql(self.stage,'SELECT * FROM migration_state')[0]
        def compare():
            oracle(self.src, 100, self.stage, phase='verified', manifest=manifest, tool=tool)
        compare()
        saved = self.base / 'control'
        shutil.copyfile(self.stage, saved)
        for stmt in [
            "UPDATE versions SET body='Child' WHERE id=2", "UPDATE versions SET title='X'",
            "UPDATE versions SET tags='X'", 'UPDATE versions SET updated=updated+1',
            'UPDATE books SET parent=NULL WHERE id=2', 'UPDATE books SET trashed=0 WHERE id=3',
            'UPDATE books SET rev=1 WHERE id=1', 'UPDATE links SET rev=2 WHERE id=1',
            "UPDATE links SET hash=printf('%064d',1) WHERE id=1",'UPDATE links SET expires=expires+1',
            'UPDATE links SET rev=NULL', 'DELETE FROM links WHERE id=1', 'DELETE FROM version_content',
            "UPDATE version_content SET body_sha256=printf('%064d',1)", "UPDATE versions SET tags=X'58'",
            'INSERT INTO books VALUES(4,NULL,1,0)', 'UPDATE migration_state SET last_rev=2',
            "INSERT INTO receipts VALUES('solo','x',printf('%064d',1),1,1,printf('%064d',2))"]:
            with self.subTest(stmt=stmt):
                shutil.copyfile(saved, self.stage)
                sql(self.stage,stmt)
                with self.assertRaises(Blocked):
                    compare()
                self.rejected('rehearsal')

    def test_07_startup(self):
        def denied(path):
            before = path.read_bytes()
            subprocess.run(['node','--input-type=module','-e',"""
                import {site} from './server.mjs'
                import {library} from './store.mjs'
                import assert from 'node:assert/strict'
                assert.throws(()=>site({PUBLIC_ORIGIN:'https://example.invalid',OWNER_PASSWORD:'x'.repeat(20)},
                  ()=>library(process.argv[1])),{status:503})
            """,path],check=True)
            self.assertEqual(path.read_bytes(), before)
        denied(self.src)
        self.run_op('prepare')
        denied(self.stage)
        self.run_op('migrate')
        denied(self.stage)
        self.run_op('verify')
        denied(self.stage)
        self.run_op('rehearsal')
        with closing(sqlite3.connect(self.target.as_uri()+'?mode=ro', uri=True)) as db:
            self.assertEqual(db.execute('SELECT count(*) FROM versions').fetchone(), (4,))
            with self.assertRaises(sqlite3.OperationalError):
                db.execute('DELETE FROM links')
        sql(self.target,'PRAGMA user_version=2')
        denied(self.target)


if __name__ == '__main__':
    unittest.main(verbosity=2)
