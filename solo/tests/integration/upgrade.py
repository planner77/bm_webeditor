"""I68-V06: the previous image may only see the pre-upgrade snapshot."""
import base64
import json
import sys
import urllib.request
from lab import ALL, EXTRA, OPENER, SOLO, docker, dump, fingerprint, folder, image_id, lab, serve

PREVIOUS='ghcr.io/planner77/bm_webeditor-solo@sha256:e4c89bb10ae4387c62e8df6869d741a3d551ba5d4aa469ee987e80737d1f2cdb'


def check(image, root):
    source=folder(root,'old')
    backups=folder(root,'backups')
    pixel=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGMQc7P5DwACpgGYJJl/ugAAAABJRU5ErkJggg==')
    with serve(PREVIOUS,source,backups=backups) as api:
        original=api.call('create',title='Old',parent=None,tags='',body='\ufeff체크\r\n')
        req=urllib.request.Request(api.origin+'/images',pixel,{'Content-Type':'image/png','Origin':api.origin,'Cookie':api.cookie})
        with OPENER.open(req,timeout=10) as response:
            asset=json.load(response)
        fig=dict(type='image',id='fig',assetId=asset['id'],alt='pixel',caption='v1')
        old=api.v2('create',title='Rich',tags='',parent=original['id'],assets=[asset],requestId='picture',
                   content=dict(kind='rich',document=dict(format='bm.document',schemaVersion=1,blocks=[fig])))
        share=api.v2('share',id=old['id'],rev=1)
        docker('exec',api.container,'node','backup.mjs','backup','/backups/before')
    tables=ALL+EXTRA
    frozen=dump(source/'solo.db',tables)
    assert len(frozen)==9 and dump(backups/'before',tables)==frozen
    name=asset['id']+'.png'
    def restore(file,target):
        docker('run','--pull=never','--rm','--read-only','--network','none','--cap-drop','ALL',
               '--mount',f'type=bind,source={backups},target=/backups,readonly',
               '--mount',f'type=bind,source={target},target=/data',image,
               'node','backup.mjs','restore','/backups/'+file)
        assert fingerprint(target/'solo.db.images'/name)==asset['sha256']
        for table,rows in zip(tables,dump(backups/file,tables)):
            assert dump(target/'solo.db',(table,))[0]==([] if table in ['links','rich_grants'] else rows)
    working=folder(root,'working')
    restore('before',working)
    value=json.loads((SOLO/'tests/model/notes.json').read_text())['content']
    value['document']['blocks'].insert(0,fig)
    with serve(image,working,backups=backups) as api:
        assert api.call('get',id=original['id'])['body']==original['body']
        api.v2('read',key=share['key'],expected=404)
        assert api.v2('get',id=old['id'])['content']==old['content']
        saved=api.v2('save',id=old['id'],baseRev=1,title='Rich',parent=original['id'],tags='',
                     assets=[asset],content=value,requestId='v2')
        assert saved['content']==value
        api.v2('share',id=old['id'],rev=2)
        docker('exec',api.container,'node','backup.mjs','backup','/backups/after')
    restored=folder(root,'restored')
    restore('after',restored)
    with serve(image,restored,readonly=True) as api:
        assert api.v2('get',id=old['id'])['content']==value
        assert api.v2('version',id=old['id'],version=1)['content']==old['content']
    with serve(PREVIOUS,source,readonly=True) as api:
        assert api.v2('get',id=old['id'])['content']==old['content']
    assert frozen==dump(source/'solo.db',tables) and fingerprint(source/'solo.db.images'/name)==asset['sha256']
    print('PASS I68-V06 previous frozen v1, isolated v2, image hashes, grants revoked and 9 tables')


if __name__=='__main__':
    with lab() as root:
        check(image_id(sys.argv[1]),root)
