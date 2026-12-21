"""New installation only. No production files, inherited interpolation or default project."""
import json
import os
from pathlib import Path
import secrets
import shutil
import socket
import subprocess
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect

from lab import Client, OPENER, SOLO, docker, image_id


def preflight(run):
    config = json.loads(run('config', '--format', 'json'))
    app = config['services']['solo']
    volumes = [v['name'] for v in config['volumes'].values()]
    if len(set(volumes)) != 2 or set(volumes).intersection(docker('volume', 'ls', '-q').splitlines()):
        raise ValueError('volumes')
    label = 'label=com.docker.compose.project=' + config['name']
    if any(docker(kind, 'ls', '-q', '--filter', label) for kind in ('network', 'volume')) or docker('ps','-aq','--filter',label):
        raise ValueError('project')
    image_id(app['image'])
    port = int(app['ports'][0]['published'])
    if app['environment']['PUBLIC_ORIGIN'] != f'http://127.0.0.1:{port}':
        raise ValueError('origin')
    with socket.socket() as s:
        s.bind(('127.0.0.1', port))


def check(image):
    project = 'solo-install-' + secrets.token_hex(8)
    password = secrets.token_hex(6)
    with TemporaryDirectory() as tmp, socket.socket() as occupied:
        occupied.bind(('127.0.0.1', 0))
        with socket.socket() as s:
            s.bind(('127.0.0.1', 0))
            port = s.getsockname()[1]
        origin = f'http://127.0.0.1:{port}'
        data, backups = project+'-data', project+'-backups'
        values = dict(SOLO_PROJECT=project, SOLO_IMAGE=image, SOLO_DATA_VOLUME=data,
                      SOLO_BACKUP_VOLUME=backups, OWNER_PASSWORD=password, PUBLIC_ORIGIN=origin, PORT=str(port))
        shutil.copy(SOLO/'compose.yaml', tmp)
        template = (SOLO/'.env.example').read_text().splitlines()
        env = {k:v for k,v in os.environ.items() if k not in values and not k.startswith(('COMPOSE_', 'SOLO_', 'LLM_', 'AI_'))}
        def setup(**patch):
            settings = {**values, **patch}
            lines = [line.split('=',1)[0]+'='+settings[line.split('=',1)[0]]
                     if line.split('=',1)[0] in settings else line for line in template]
            (Path(tmp)/'.env').write_text('\n'.join(lines)+'\n')
        def run(*args):
            return subprocess.run(['docker','compose','--env-file','.env','-f','compose.yaml',*args],
                                  cwd=tmp,env=env,text=True,check=True,capture_output=True).stdout.strip()
        busy = str(occupied.getsockname()[1])
        for patch, reason in [({'OWNER_PASSWORD':''},'config'), ({'SOLO_IMAGE':project+':absent'},'image'),
                              ({'SOLO_BACKUP_VOLUME':data},'volumes'), ({'PORT':busy},'origin'),
                              ({'PORT':busy,'PUBLIC_ORIGIN':'http://127.0.0.1:'+busy},'bind')]:
            setup(**patch)
            try:
                preflight(run)
            except subprocess.CalledProcessError as err:
                assert ('image' if 'inspect' in err.cmd else 'config') == reason
            except ValueError as err:
                assert str(err) == reason
            except OSError as err:
                assert reason == 'bind' and err.errno == 98
            else:
                raise AssertionError(reason)
        setup()
        run('config','--quiet')
        preflight(run)
        try:
            run('up','-d','--pull','never','--no-build','--wait','solo')
            cid = run('ps','-q','solo')
            assert docker('inspect','-f','{{.Image}}',cid) == image_id(image)
            mounts = json.loads(docker('inspect','-f','{{json .Mounts}}',cid))
            assert {m['Destination']:m['Name'] for m in mounts if m['Type']=='volume'} == {'/data':data,'/backups':backups}
            for patch, reason in [({'SOLO_PROJECT':project+'-other'},'volumes'),
                                  ({'SOLO_DATA_VOLUME':data+'2','SOLO_BACKUP_VOLUME':backups+'2'},'project')]:
                setup(**patch)
                try:
                    preflight(run)
                except ValueError as err:
                    assert str(err) == reason
                else:
                    raise AssertionError(reason)
            setup()
            with OPENER.open(origin+'/readyz') as response:
                assert json.load(response)['ready']
            api = Client(origin,cid)
            api.call('login',password=password+'x',expected=401)
            api.call('login',password=password)
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
                page = browser.new_page()
                page.goto(origin)
                def click(label):
                    page.get_by_role('button',name=label,exact=True).click()
                def save():
                    page.keyboard.press('Control+s')
                    expect(page.get_by_text('저장 완료',exact=True)).to_be_visible()
                page.get_by_label('소유자 비밀번호').fill(password)
                click('로그인')
                title = page.get_by_label('제목',exact=True)
                title.fill('Parent')
                save()
                click('더보기')
                click('하위 문서 만들기')
                title.fill('Child')
                click('표 삽입')
                editor = page.locator('.ProseMirror')
                editor.locator('td p').last.click()
                page.keyboard.insert_text('cell')
                page.keyboard.press('ArrowDown')
                page.keyboard.insert_text('tail')
                expect(editor.locator('table + p')).to_have_text('tail')
                click('집중 보기')
                click('전체 화면')
                expect(page.locator('.shell:fullscreen')).to_have_css('background-color','rgb(255, 255, 255)')
                page.evaluate('document.exitFullscreen()')
                expect(page.locator('.wide')).to_have_count(0)
                save()
                child = api.v2('get',id=2)
                assert child['rev']==1 and child['parent']==1 and child['content']['kind']=='rich'
                browser.close()
            doc = api.call('create',title='Install',tags='',parent=None,body='old\r\n')
            saved = api.call('save',**{**doc,'body':'new'})
            run('logs','--tail','10','solo')
            run('stop','solo')
            run('start','--wait','solo')
            for recreate in (False,True):
                if recreate:
                    run('up','-d','--force-recreate','--pull','never','--no-build','--wait','solo')
                    assert cid != run('ps','-q','solo')
                api.call('login',password=password)
                assert api.v2('get',id=2) == child
                assert api.call('get',id=doc['id']) == saved
                assert api.call('version',id=doc['id'],version=1)['body'] == doc['body']
        finally:
            setup()
            run('down','--volumes')
    print('PASS #61 clean installation, seven conflicts, login, stop/start, recreate, versions',flush=True)


if __name__ == '__main__':
    import sys
    check(sys.argv[1])
