"""Only ephemeral, test-owned Docker bind mounts. No host data directory option."""
from contextlib import contextmanager
from pathlib import Path
from hashlib import sha256
import json
import os
import re
import secrets
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

SOLO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(SOLO/'tests/migration'))
from images import V0, V1
from fixture import seed, sql, dump, M1, OLD, KEY, CURRENT, ALL, BASE, execute, Blocked

FALLBACK = 'sha256:8c50876a0b79db021bad894c5d264e25a12744cf02087813dad7de0c66b7fd01'
EXTRA = ('drafts','manifests','rich_grants')
R1 = json.loads((SOLO/'tests/model/r1.json').read_text())
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))

def docker(*args, env=None):
    return subprocess.check_output(['docker',*args],text=True,env=env,timeout=90).strip()

def image_id(image):
    value=docker('image','inspect','-f','{{.Id}}',image)
    if not re.fullmatch(r'sha256:[0-9a-f]{64}',value):
        raise ValueError('expected a local immutable image')
    return value

def fingerprint(path):
    return sha256(path.read_bytes()).hexdigest()

def version(path):
    return sql(path,'PRAGMA user_version')[0][0]

def folder(root,name):
    directory=root/name
    directory.mkdir(mode=0o700)
    return directory

@contextmanager
def lab():
    if not __debug__ or os.getuid()!=1000:
        raise RuntimeError('requires Python assertions and UID 1000')
    os.umask(0o077)
    with tempfile.TemporaryDirectory(prefix='bm-v12-') as d:
        yield Path(d)

class Client:
    def __init__(self,origin,container):
        self.origin=origin
        self.container=container
        self.cookie=''
    def call(self,op,expected=200,**args):
        req=urllib.request.Request(self.origin+'/api',json.dumps(dict(op=op,**args)).encode(),
            {'Origin':self.origin,'Content-Type':'application/json','Cookie':self.cookie})
        try:
            resp=OPENER.open(req,timeout=10)
        except urllib.error.HTTPError as error:
            resp=error
        with resp:
            assert resp.status==expected,(op,expected,resp.status)
            if op=='login' and expected==200:
                self.cookie=resp.headers['Set-Cookie'].split(';')[0]
            return json.load(resp)
    def v2(self,op,**args):
        return self.call(op,protocolVersion=2,**args)

@contextmanager
def serve(image,directory,*,readonly=False,backups=None):
    single=readonly and directory.is_file()
    path=directory if single else directory/'solo.db'
    if path.exists():
        assert version(path)==(0 if image==V0 else 1)
    if readonly:
        assert path.exists() and image not in [V0,V1,FALLBACK]
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    origin='http://127.0.0.1:'+str(port)
    password=secrets.token_urlsafe(24)
    env=dict(os.environ,OWNER_PASSWORD=password)
    target='/data/solo.db' if single else '/data'
    mounts=['--mount',f'type=bind,source={directory},target={target}'+(',readonly' if readonly else '')]
    if backups:
        mounts+=['--mount',f'type=bind,source={backups},target=/backups']
    cid=docker('run','-d','--rm','--pull','never','--read-only','--cap-drop','ALL',
        '--security-opt','no-new-privileges','--health-interval','1s','--health-retries','5',
        '-p',f'127.0.0.1:{port}:8310','-e','OWNER_PASSWORD','-e','PUBLIC_ORIGIN='+origin,
        '-e','SOLO_READ_ONLY='+str(int(readonly)),*mounts,image,env=env)
    try:
        for _ in range(80):
            status=docker('inspect','-f','{{.State.Health.Status}}',cid)
            if status=='healthy':
                break
            time.sleep(.15)
        assert status=='healthy'
        assert docker('inspect','-f','{{.Image}}',cid)==image_id(image)
        assert docker('exec',cid,'node','-p','process.getuid()+":"+process.getgid()')=='1000:1000'
        with OPENER.open(origin+'/readyz',timeout=5) as r:
            assert r.status==200
        client=Client(origin,cid)
        client.call('list',expected=401)
        client.call('login',password=password)
        assert client.cookie
        yield client
    finally:
        docker('stop','-t','10',cid)
