"""An isolated switch rehearsal. Never accepts a data pathname or a production origin."""
import shutil
from pathlib import Path
import urllib.error
from playwright.sync_api import sync_playwright,expect
from lab import (lab,OPENER,version,folder,serve,docker,image_id,execute,Blocked,dump,seed,fingerprint,
                 V0,V1,FALLBACK,KEY,OLD,CURRENT,ALL,EXTRA,R1,sys,os,time,json,SOLO)

def inspect_read_only(api):
    status=api.v2('status')
    assert status['readOnly'] is True and not status['richUI'] and not status['richSharing'] and status['model'] is None
    for path in ['/','/app.js']:
        try:
            OPENER.open(api.origin+path,timeout=5)
        except urllib.error.HTTPError as err:
            assert err.code==403
            err.close()
        else:
            raise AssertionError('editor exposed during API inspection')
    assert api.call('read',key=KEY)['body']==OLD
    assert api.v2('get',id=1)['content']['source']==CURRENT
    assert len(api.v2('history',id=1))==2
    assert api.v2('version',id=1,version=1)['content']['source']==OLD
    assert not api.v2('drafts')
    assert {(r['id'],r['parent'],r['trashed']) for r in api.v2('list')}=={(1,None,0),(2,1,0),(3,None,1)}
    for op in ('create','save','restore','trash','recover','share','revoke','draft','discard','claim','assist'):
        api.v2(op,expected=403)
    api.call('create',expected=403,body='v0',parent=None,title='legacy',tags='')
    api.call('logout')
    api.call('get',expected=401,id=1)

def browser_check(api):
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
        page=browser.new_page()
        page.set_default_timeout(6000)
        errors=[]
        def route(r):
            if r.request.url.startswith(api.origin+'/'):
                r.continue_()
            else:
                errors.append('external')
                r.abort()
        page.route('**/*',route)
        page.on('pageerror',lambda _:errors.append('script'))
        page.context.add_cookies([dict(name=api.cookie.split('=')[0],value=api.cookie.split('=')[1],url=api.origin)])
        page.goto(api.origin)
        def click(name):
            page.get_by_role('button',name=name,exact=True).click()
        expect(page.locator('.ProseMirror th')).to_contain_text('=1+1')
        click('더보기')
        with page.expect_download() as data:
            click('서식 보존 .bmdoc.json 내보내기')
        assert json.loads(data.value.path().read_bytes())==R1
        click('Markdown 사본 검토')
        dialog=page.get_by_role('dialog')
        for code in ['MERGE','WIDTH','IMAGE','MANIFEST','ROUND_TRIP']:
            expect(dialog).to_contain_text(code)
        click('닫기')
        assert len(api.v2('history',id=4))==1
        click('더보기')
        click('Markdown 사본 검토')
        with page.expect_download() as export:
            click('손실 확인 후 .md 다운로드')
        assert '=1+1' in export.value.path().read_text()
        assert len(api.v2('history',id=4))==1 and not errors
        browser.close()

def run(image,base):
    assert image not in {image_id(V0),image_id(V1),image_id(FALLBACK)}
    start=time.monotonic()
    migration=folder(base,'migration')
    src=migration/'frozen.v0.db'
    active=migration/'candidate.v1.db'
    job=migration/'job'
    probe=base/'probe.db'
    seed(probe)
    header=probe.read_bytes()
    for suffix in ['-journal','-wal','-shm','']:
        target=Path(str(probe)+suffix)
        target.write_bytes(b'pending' if suffix else header[:18]+bytes([2,2])+header[20:])
        before={f:f.read_bytes() for f in base.glob('probe.db*')}
        try:
            version(probe)
        except Blocked as err:
            assert err.reason==('SIDECAR' if suffix else 'HEADER')
        else:
            raise AssertionError('unclean source accepted')
        assert {f:f.read_bytes() for f in base.glob('probe.db*')}==before
        target.unlink()
    print('PASS V12 host rejected 4 unclean inputs before mount',flush=True)
    seed(src)
    frozen=fingerprint(src)
    def step(op,**args):
        return execute(op,job,src if op in ('inspect','prepare') else None,
                       active if op=='rehearsal' else None,**args)
    stats=step('inspect')
    assert stats['versions']==4 and stats['books']==3
    step('prepare')
    assert step('migrate')['inserted']==4
    assert step('resume')['inserted']==0
    step('verify')
    step('rehearsal')
    step('rehearsal',check='candidate')
    assert dump(active)==dump(src)==dump(job/'backup.db')
    print('PASS V12 inspection and migration',stats['required'],'bytes required',
          round(time.monotonic()-start,3),'s',flush=True)
    current=folder(base,'candidate')
    db=current/'solo.db'
    before=fingerprint(active)
    # Mount the exact sealed file. A rename changes ctime and invalidates the receipt.
    with serve(image,active,readonly=True) as api:
        inspect_read_only(api)
    assert fingerprint(active)==before and dump(active)==dump(src)
    step('rehearsal',check='candidate')
    step('rehearsal',recovery='before')
    step('rehearsal',check='before')
    old=folder(base,'before')
    shutil.copyfile(migration/'return.v0.db',old/'solo.db')
    with serve(V0,old) as legacy:
        assert legacy.call('read',key=KEY)['body']==OLD
        assert legacy.call('get',id=1)['body']==CURRENT
    assert dump(old/'solo.db')==dump(src)
    print('PASS V12 read-only API denials 12, unchanged; stopped candidate then isolated v0 rollback',flush=True)

    backups=folder(base,'backups')
    request=dict(requestId='r1',parent=None,title=R1['title'],tags=', '.join(R1['tags']),
                 content=R1['content'],assets=R1['assets'])
    draft=dict(ticket=dict(draftKey='doc_4',session='integration',seq=1),baseRev=1,
               change=dict(parent=None,title='excluded',tags='',content=dict(kind='markdown',source='secret-draft')))
    # Explicit synthetic switch. No writable server starts before this point.
    step('rehearsal',check='candidate')
    active.rename(db)
    try:
        with serve(image,current) as writer:
            assert writer.call('read',key=KEY)['body']==OLD
            saved=writer.v2('create',**request)
            assert (saved['id'],saved['rev'])==(4,1)
            print('PASS V12 first write UTC epoch ms',saved['updated'],'rev 1',flush=True)
            writer.v2('draft',**draft)
            writer.v2('revoke',id=1)
            writer.v2('save',id=2,baseRev=1,title='move',parent=None,tags='',metadataOnly=True,requestId='move')
            writer.v2('trash',id=2,rev=2)
            link=writer.v2('share',id=4,rev=1)['key']
        def inspect(api,disaster=False):
            assert api.v2('get',id=4)['content']==R1['content']
            assert api.v2('get',id=4)['assets']==R1['assets']
            assert api.v2('get',id=2)['trashed']==1
            assert api.v2('get',id=2)['parent'] is None
            assert api.v2('drafts')[0]['change']==draft['change']
            assert not api.v2('list',q='secret-draft')
            api.call('read',key=KEY,expected=404)
            if disaster:
                api.v2('read',key=link,expected=404)
            else:
                public=api.v2('read',key=link)
                assert public['display'][2]['rows'][0]['cells'][0]['rowspan']==2
                assert 'secret-draft' not in json.dumps(public)
        with serve(image,current,backups=backups) as again:
            assert again.container!=writer.container
            inspect(again)
            browser_check(again)
            docker('exec',again.container,'node','backup.mjs','backup','/backups/live.db')
            inspect(again)
        expected=dump(db,ALL+EXTRA)
        assert expected==dump(backups/'live.db',ALL+EXTRA)
        print('PASS V12 recreation, R1 file, Markdown loss cancel/confirm, online backup',flush=True)
    finally:
        db.rename(active)
    restored=folder(base,'disaster')
    docker('run','--rm','--network','none','--read-only','--pull','never','--cap-drop','ALL',
           '--mount',f'type=bind,source={backups},target=/backups,readonly',
           '--mount',f'type=bind,source={restored},target=/data',image,
           'node','backup.mjs','restore','/backups/live.db')
    with serve(image,restored,readonly=True) as recovery:
        inspect(recovery,True)
    for table,rows in zip(ALL+EXTRA,expected):
        assert dump(restored/'solo.db',(table,))[0]==([] if table in ['links','rich_grants'] else rows)
    try:
        step('rehearsal',recovery='before')
    except Blocked as exc:
        assert exc.reason=='WRITES'
    else:
        raise AssertionError('v0 rollback allowed after writes')
    step('rehearsal',recovery='after')
    step('rehearsal',check='after')
    assert dump(migration/'archive.v0.db')==dump(src)
    assert dump(migration/'archive.v1.db',ALL+EXTRA)==expected
    rollback=folder(base,'after')
    target=rollback/'solo.db'
    shutil.copyfile(migration/'return.v1.db',target)
    assert dump(target,ALL+EXTRA)==expected
    with serve(FALLBACK,rollback) as prior:
        inspect(prior)
        assert prior.v2('create',**request)==saved
    assert dump(target,ALL+EXTRA)==expected
    assert fingerprint(src)==frozen
    print('PASS V12 disaster revoked, stale rollback denied, previous compatible image 9 tables',
          [len(t) for t in expected],sum(p.stat().st_size for p in base.rglob('*') if p.is_file()),
          'bytes retained',round(time.monotonic()-start,3),'s',flush=True)

if __name__=='__main__':
    with lab() as workspace:
        run(image_id(sys.argv[1]),workspace)
