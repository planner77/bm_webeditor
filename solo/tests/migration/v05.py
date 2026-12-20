from fixture import *
from unittest.mock import patch
import fcntl
import shutil
import time


def product(mode, path, module='store.mjs'):
    subprocess.run(['node',HERE/'continuity.mjs',mode,path,HERE.parent/'model/r1.json',module],check=True)


def copy(source, dest, restore=False):
    subprocess.run(['node','--input-type=module','-e',"""
        import {copyDatabase} from './backup.mjs'
        await copyDatabase(process.argv[1],process.argv[2],process.argv[3]==='True')
    """,source,dest,str(restore)],check=True)


class V05(Case):
    def test_01_frozen_pins_and_paths(self):
        for file in ('src','backup','stage'):
            self.reset()
            self.run_op('prepare')
            path = getattr(self, file)
            other = self.base / 'other'
            shutil.copyfile(path, other)
            other.replace(path)
            self.rejected('migrate')
        for field in ('tools','batch','manifest','schema','at'):
            self.reset()
            self.run_op('prepare')
            info = self.job / 'job.json'
            job = json.loads(info.read_bytes())
            job[field] = 'drift'
            info.write_text(json.dumps(job,sort_keys=True,separators=(',',':')))
            self.rejected('migrate')
        for name in ('src','backup'):
            self.reset()
            self.run_op('prepare')
            sql(getattr(self,name),'UPDATE versions SET updated=77')
            self.rejected('migrate')
        for link in ('symlink_to','hardlink_to'):
            self.reset()
            tmp = self.base / link
            self.src.rename(tmp)
            getattr(self.src,link)(tmp)
            self.rejected('prepare')
        self.reset()
        with self.assertRaises(Blocked):
            execute('prepare',self.src,self.src)
        self.through('verify')
        with self.assertRaises(Blocked):
            execute('rehearsal',self.job,target=self.src)
        self.target.write_bytes(b'keep')
        self.cli('rehearsal',False)
        self.assertEqual(self.target.read_bytes(), b'keep')
        self.target.unlink()
        self.target.symlink_to(self.src)
        self.cli('rehearsal',False)
        self.assertTrue(self.target.is_symlink())

    def test_01_locks_and_hot(self):
        self.run_op('prepare')
        fd = os.open(self.root,os.O_DIRECTORY)
        try:
            fcntl.flock(fd,fcntl.LOCK_EX)
            self.assertEqual(self.cli('migrate',False)['exit'],4)
        finally:
            os.close(fd)
        for path in (self.src,self.stage,self.backup):
            with closing(sqlite3.connect(path)) as writer:
                writer.execute('BEGIN IMMEDIATE')
                self.assertEqual(self.cli('migrate',False)['exit'],4)
        def writer(point):
            if point == 'after-commit':
                sql(self.stage,'UPDATE versions SET title="changed"')
        self.assertRaisesRegex(Blocked,'WRITER',self.run_op,'migrate',event=writer)
        self.rejected('resume')
        for mode in ('DELETE','WAL'):
            self.reset(['x'*50000]*10)
            p = subprocess.run([sys.executable,'-c',"""
import sqlite3,os,sys
db=sqlite3.connect(sys.argv[1])
db.execute('PRAGMA journal_mode='+sys.argv[2])
db.execute('PRAGMA cache_size=2')
db.execute("UPDATE versions SET body=zeroblob(50000)")
os.kill(os.getpid(),9)
""",self.src,mode])
            self.assertEqual(p.returncode,-9)
            snapshot = lambda: {p.name:p.read_bytes() for p in self.root.iterdir()}
            start = snapshot()
            self.assertGreater(len(start),1)
            self.rejected('prepare')
            self.assertEqual(start,snapshot())

    def test_02_io(self):
        subprocess.run(['unshare','-Urnm',sys.executable,HERE/'space.py'],check=True)
        for fn in ('fsync','link'):
            self.reset()
            self.through('verify')
            with patch('files.os.'+fn,side_effect=OSError('injected')):
                self.assertRaises(OSError,self.run_op,'rehearsal')
            self.assertFalse(self.target.exists())
            self.run_op('rehearsal')
        self.reset()
        self.root.chmod(0o500)
        try:
            if os.geteuid()!=0:
                with self.assertRaises(PermissionError):
                    self.job.mkdir()
            self.cli('prepare',False)
        finally:
            self.root.chmod(0o700)
        self.through('verify')
        def deny(point):
            if point == 'before-publish':
                self.root.chmod(0o500)
        try:
            self.assertRaises(PermissionError,self.run_op,'rehearsal',event=deny)
        finally:
            self.root.chmod(0o700)
        self.assertFalse(self.target.exists())
        def race(point):
            if point == 'before-publish':
                self.target.write_bytes(b'keep')
        self.assertRaises(Blocked,self.run_op,'rehearsal',event=race)
        self.assertEqual(self.target.read_bytes(),b'keep')

    def test_02_kill_publication(self):
        for event in ('before-backup','after-backup','before-stage','after-stage'):
            self.reset()
            before = self.src.read_bytes()
            self.crash('prepare',event)
            self.assertEqual(self.src.read_bytes(),before)
            self.assertFalse((self.job / 'job.json').exists())
            self.rejected('resume')
        for event in ('before-verified','after-verified'):
            self.reset()
            self.through('migrate')
            self.crash('verify',event)
            self.assertEqual(sql(self.stage,'SELECT phase FROM migration_state'),
                             [('copying' if event.startswith('before') else 'verified',)])
            self.run_op('verify')
            self.crash('rehearsal','before-publish')
            self.assertFalse(self.target.exists())
            self.run_op('rehearsal')

    def test_02_publication_errors(self):
        for failure in ('directory', 'unlink', 'late'):
            with self.subTest(failure=failure):
                self.reset()
                self.through('verify')
                sync, unlink = os.fsync, Path.unlink
                def fail_sync(fd):
                    if failure=='directory' and self.target.exists():
                        raise OSError('injected directory fsync')
                    sync(fd)
                def fail_unlink(path, *args, **kwargs):
                    if failure=='unlink' and path.name=='copy.db' and self.target.exists():
                        raise OSError('injected unlink')
                    unlink(path,*args,**kwargs)
                def after(point):
                    if failure=='late' and point=='after-publish':
                        raise OSError('injected final check')
                with patch('files.os.fsync',fail_sync),patch.object(Path,'unlink',fail_unlink):
                    self.assertRaises(OSError,self.run_op,'rehearsal',event=after)
                self.assertFalse(self.target.exists())
                self.run_op('rehearsal')

    def test_01_verified_tamper(self):
        self.through('migrate')
        sql(self.stage,"UPDATE migration_state SET phase='verified'")
        self.rejected('rehearsal')
        self.reset()
        self.through('verify')
        sql(self.stage,'PRAGMA application_id=1')
        self.rejected('rehearsal')

    def test_02_kill_after_link_has_no_receipt(self):
        self.through('verify')
        self.crash('rehearsal','after-publish')
        self.assertFalse((self.job / 'candidate.json').exists())
        self.assertTrue(self.target.exists())
        before = self.target.read_bytes()
        self.cli('rehearsal',False,check='candidate')
        self.cli('rehearsal',False,'before')
        self.cli('rehearsal',False,'after')
        self.cli('rehearsal',False)
        self.assertEqual(self.target.read_bytes(),before)

    def test_02_incomplete_return(self):
        for event in ('after-fallback','after-return'):
            self.reset()
            self.through()
            self.cli('rehearsal',check='candidate')
            product('write',self.target)
            self.crash('after',event)
            self.assertTrue((self.root/'archive.v0.db').exists())
            self.cli('rehearsal',False,check='after')
            self.cli('rehearsal',False,'after')
            self.assertFalse((self.job/'after.json').exists())

    def test_03_links(self):
        self.through()
        product('before',self.target)
        disaster = self.base / 'restore.db'
        copy(self.target,disaster,True)
        self.assertEqual(sql(disaster,'SELECT * FROM links'),[])
        product('disaster',disaster)
        self.assertEqual(dump(disaster,('books','versions')),dump(self.src,('books','versions')))
        self.assertEqual(dump(self.target),dump(self.src))

    def test_04_before(self):
        self.through()
        product('before',self.target)
        begin = time.monotonic()
        self.assertEqual(dump(self.src),dump(self.target))
        with closing(sqlite3.connect(self.target)) as writer:
            writer.execute('BEGIN IMMEDIATE')
            self.assertEqual(self.cli('rehearsal',False,'before')['exit'],4)
            self.assertFalse((self.root/'return.v0.db').exists())
        self.assertEqual(self.cli('rehearsal',True,'before')['phase'],'return-v0')
        self.cli('rehearsal',check='before')
        frozen = self.root / 'return.v0.db'
        product('legacy',frozen,legacy(self.base))
        self.assertEqual(dump(self.src),dump(frozen))
        print('PASS v0 return',round(time.monotonic()-begin,3),frozen.stat().st_size,flush=True)
        sql(self.target,'DELETE FROM links')
        self.assertNotEqual(dump(self.src),dump(self.target))
        self.assertEqual(self.cli('rehearsal',False,'before')['error'],'WRITES')
        with self.assertRaises(subprocess.CalledProcessError) as denied:
            product('legacy',self.target,legacy(self.base))
        self.assertEqual(denied.exception.returncode,42)

    def test_05_extension_continuity(self):
        self.through()
        subprocess.run(['node','--input-type=module','-e',"""
            import {library} from './store.mjs'
            import file from './tests/model/r1.json' with {type:'json'}
            const db=library(process.argv[1])
            const run=(op,data)=>db.run(op,{protocolVersion:2,...data})
            const change={parent:null,title:'R1',tags:'',content:file.content,assets:file.assets}
            const {id}=run('create',{...change,requestId:'extension'})
            run('share',{id,rev:1})
            run('draft',{baseRev:1,ticket:{draftKey:'doc_'+id,session:'test',seq:1},change})
            db.close()
        """,self.target],check=True)
        self.assertEqual(self.cli('rehearsal',False,'before')['error'],'WRITES')
        self.cli('rehearsal',True,'after')
        self.cli('rehearsal',check='after')
        tables = ALL + ('manifests','rich_grants','drafts')
        for name in ['archive.v1.db','return.v1.db']:
            self.assertEqual(dump(self.target,tables),dump(self.root/name,tables))
        sql(self.root/'archive.v1.db','DELETE FROM drafts')
        self.cli('rehearsal',False,check='after')

    def test_05_after(self):
        self.through()
        product('write',self.target)
        begin = time.monotonic()
        self.assertEqual(self.cli('rehearsal',False,'before')['error'],'WRITES')
        result = self.cli('rehearsal',True,'after')
        self.assertEqual((result['phase'],result['currentVersions'],result['receipts']),('return-v1',6,1))
        previous, saved, running = [self.root / name for name in ('archive.v0.db','archive.v1.db','return.v1.db')]
        self.assertEqual(dump(self.src),dump(previous))
        self.assertNotEqual(dump(previous),dump(saved))
        self.assertEqual(dump(self.target,ALL),dump(saved,ALL))
        self.assertEqual(sql(saved,'SELECT count(*) FROM receipts'),[(1,)])
        self.assertEqual(sql(saved,'SELECT count(*) FROM links'),[(1,)])
        self.cli('rehearsal',check='after')
        product('replay',running)
        self.assertEqual(dump(saved,ALL),dump(running,ALL))
        sql(saved,'DELETE FROM links')
        self.cli('rehearsal',False,check='after')
        print('PASS v1 return',round(time.monotonic()-begin,3),
              sum(p.stat().st_size for p in (previous,saved,running)),flush=True)


if __name__ == '__main__':
    unittest.main(verbosity=2)
