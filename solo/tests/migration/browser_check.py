from fixture import *
import secrets
import shutil
from playwright.sync_api import sync_playwright, expect


class Browser(Case):
    def test_migrated(self):
        self.through()
        self.cli('rehearsal',check='candidate')
        db = self.base / 'solo.db'
        shutil.copyfile(self.target, db)
        secret = secrets.token_urlsafe()
        # Bind first, then set the loopback origin using the actual port.
        code = """
            import {site} from './server.mjs'
            import {createServer} from 'node:http'
            const listener=createServer()
            listener.listen(0,'127.0.0.1',()=>{
              const origin='http://127.0.0.1:'+listener.address().port
              const server=site({...process.env,PUBLIC_ORIGIN:origin})
              listener.on('request',server.listeners('request')[0])
              console.log(origin)
            })
        """
        with subprocess.Popen(['node','--input-type=module','-e',code],stdout=subprocess.PIPE,text=True,
                              env=dict(os.environ,OWNER_PASSWORD=secret,DATA_DIR=str(self.base))) as proc:
            try:
                origin = proc.stdout.readline().strip()
                self.assertTrue(origin.startswith('http://127.0.0.1:'))
                with sync_playwright() as p:
                    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
                    page, guest = browser.new_page(), browser.new_page()
                    for tab in (page,guest):
                        tab.set_default_timeout(5000)
                        tab.route('**/*',lambda route: route.continue_() if
                                  route.request.url.startswith(origin+'/') else route.abort())
                    self.assertTrue(page.request.get(origin+'/readyz').ok)
                    def api(tab, op, **fields):
                        return tab.request.post(origin+'/api',headers={'Origin':origin},data=dict(op=op,**fields))
                    self.assertTrue(api(page,'login',password=secret).ok)
                    self.assertEqual(len(api(page,'list').json()),3)
                    self.assertEqual(len(api(page,'history',id=1).json()),2)
                    self.assertEqual(api(page,'version',id=1,version=1).json()['body'],OLD)
                    page.goto(origin)
                    expect(page.get_by_label('제목',exact=True)).to_have_value('원본')
                    page.get_by_role('button',name='더보기',exact=True).click()
                    with page.expect_download() as dl:
                        page.get_by_role('button',name='본문 .md 내보내기').click()
                    self.assertEqual(dl.value.path().read_bytes(),CURRENT.encode())
                    self.assertEqual(api(guest,'list').status,401)
                    guest.goto(origin+'/#read='+KEY)
                    expect(guest.locator('article')).to_contain_text('복귀')
                    for key in ('expired','trashed'):
                        self.assertEqual(api(guest,'read',key=key).status,404)
                    browser.close()
            finally:
                proc.terminate()
                proc.wait()
        self.assertEqual(dump(db,ALL),dump(self.target,ALL))


if __name__ == '__main__':
    unittest.main(verbosity=2)
