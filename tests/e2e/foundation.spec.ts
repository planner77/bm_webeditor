import { test, expect, devices } from '@playwright/test'
import type { BrowserContext, Page } from '@playwright/test'
import { foundationDocument } from '@bm/fixtures'

function addresses(baseURL: string | undefined) {
  const hub = new URL(baseURL!)
  const hubPort = Number(hub.port)
  const docPort = hubPort + 1
  return { hubPort, docPort, doc: 'http://127.0.0.1:' + docPort }
}
const paragraph = foundationDocument.paragraph
const fixture = foundationDocument.fixture
const draftKey = ['bm-draft', 'v1', 'DOC-A', 'NATIVE', fixture.caseId, fixture.fixtureVersion, fixture.hash].join(':')
const heading = '편집기를 열 수 없습니다'
const editor = (page: Page) => page.getByRole('textbox', { name: '문단 편집' })

function observe(context: BrowserContext, hubPort: number, docPort: number) {
  const problems: string[] = []
  const requests: string[] = []
  function local(raw: string) {
    const url = new URL(raw)
    if (!['http:', 'ws:'].includes(url.protocol) || url.hostname !== '127.0.0.1' ||
        ![String(hubPort), String(docPort)].includes(url.port)) problems.push('egress ' + raw)
  }
  context.on('request', request => { requests.push(request.url()); local(request.url()) })
  context.on('requestfailed', request => problems.push('failed ' + request.url()))
  context.on('response', response => {
    if (response.status() >= 400) problems.push('HTTP ' + response.status() + ' ' + response.url())
  })
  context.on('serviceworker', worker => local(worker.url()))
  context.on('page', page => {
    page.on('websocket', socket => local(socket.url()))
    page.on('worker', worker => local(worker.url()))
    page.on('pageerror', error => problems.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error') problems.push(message.text())
    })
  })
  return { problems, requests }
}

test('I3-V05/V08 four tabs, gate routes, four pairs, invalid requests and zero external runtime requests', async ({ context, baseURL }, info) => {
  const { hubPort, docPort, doc } = addresses(baseURL)
  const trace = observe(context, hubPort, docPort)
  const page = await context.newPage()
  await page.goto('/')
  await expect(page.getByRole('heading', { name: '문서 비교' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'EXTENDED' })).toBeEnabled()
  const launch = page.getByRole('link', { name: '편집기 열기' })
  await expect(launch).toHaveAttribute('href', new RegExp('^' + doc + '/\\?'))
  await expect(page.locator('body')).not.toContainText('DOC-A')
  await launch.click()
  await expect(editor(page)).toHaveText(paragraph)
  await expect(editor(page)).toBeEditable()
  await editor(page).fill('Cold to warm 합성')
  await page.getByRole('link', { name: 'Hub로 돌아가기' }).click()
  await page.getByRole('link', { name: /CKEditor 5/ }).click()
  await expect(page.getByRole('link', { name: '편입 조건 보기' })).toHaveAttribute('href', 'https://github.com/planner77/bm_webeditor/issues/28')
  await expect(launch).toHaveCount(0)
  await page.getByRole('link', { name: '시트 비교' }).click()
  await expect(page.getByRole('link', { name: '편입 조건 보기' })).toHaveAttribute('href', 'https://github.com/planner77/bm_webeditor/issues/27')
  await page.getByRole('link', { name: /FortuneSheet/ }).click()
  await expect(page.getByRole('link', { name: '편입 조건 보기' })).toHaveAttribute('href', 'https://github.com/planner77/bm_webeditor/issues/26')
  await expect(launch).toHaveCount(0)
  await page.screenshot({ path: info.outputPath('blocked-sheet.png') })
  await page.getByRole('link', { name: '통합 비교' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(4)
  await expect(launch).toHaveCount(0)
  await page.getByRole('link', { name: '결과' }).click()
  await expect(page.getByRole('status')).toHaveText('아직 측정한 평가 결과가 없습니다.')
  await page.screenshot({ path: info.outputPath('results-empty.png') })

  for (const url of ['/unknown', '/?candidate=SHEET-A', '/document?next=https://fixture.invalid',
    '/document?candidate=DOC-A&candidate=DOC-B', '/document?mode=EXTENDED', '/document?mode=EXTENDED&candidate=DOC-B&case=F06-C01', '/?case=unknown']) {
    await page.goto(url)
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(launch).toHaveCount(0)
  }
  const beforeBlockedRoutes = trace.requests.length
  for (const query of ['candidate=DOC-B', 'candidate=SHEET-A&mode=NATIVE&case=F06-C01',
    'candidate=SHEET-B&mode=NATIVE&case=F06-C01', 'candidate=DOC-A&mode=EXTENDED&case=F12-C01',
    'candidate=DOC-A&mode=EXTENDED&case=F06-C01&mode=NATIVE',
    'candidate=DOC-A&mode=NATIVE&case=F12-C01', 'candidate=DOC-A&mode=NATIVE&next=https://fixture.invalid']) {
    await page.goto(doc + '/?' + query)
    await expect(page.getByRole('heading', { name: heading })).toBeVisible()
    await expect(editor(page)).toHaveCount(0)
  }
  expect(trace.requests.slice(beforeBlockedRoutes).filter(url => /(?:\/assets\/(?:editor|entry)-[^/]+\.js$|\/src\/(?:editor\.tsx|extended\/entry\.tsx)$|\/@tiptap(?:\/|_))/.test(new URL(url).pathname))).toEqual([])
  await page.goto('/document')
  await page.getByLabel('시나리오').selectOption('F05-C01')
  await expect(launch).toHaveAttribute('href', /case=F05-C01$/)
  await page.getByLabel('시나리오').selectOption('F06-C01')
  await launch.click()
  await expect(editor(page)).toHaveText('Cold to warm 합성')
  await page.getByRole('button', { name: '초기화', exact: true }).click()
  await page.getByRole('button', { name: '초안 초기화' }).click()
  await expect(editor(page)).toHaveText(paragraph)
  expect(trace.problems).toEqual([])
  console.log(`Runtime requests observed (${hubPort === 5173 ? 'dev' : 'production'}): ${trace.requests.length}, 0 outside loopback`)
})

test('I3-V06 context isolation, keyboard cancel, ten explicit editor disposals and stale node check', async ({ page, browser, baseURL }, info) => {
  const { doc } = addresses(baseURL)
  await page.goto('/')
  await page.getByRole('link', { name: '편집기 열기' }).click()
  await editor(page).fill('현재 탭 초안')
  await expect(page.getByRole('status')).toContainText('저장했습니다')
  const before = await page.evaluate(key => sessionStorage.getItem(key), draftKey)
  await page.getByRole('link', { name: 'Hub로 돌아가기' }).click()
  await page.getByRole('link', { name: /CKEditor 5/ }).click()
  await page.getByRole('link', { name: /Tiptap/ }).click()
  await page.getByRole('link', { name: '편집기 열기' }).click()
  await expect(editor(page)).toHaveText('현재 탭 초안')
  await expect(page.getByRole('status')).toContainText('복원했습니다')
  expect(await page.evaluate(key => sessionStorage.getItem(key), draftKey)).toBe(before)
  const separate = await browser.newContext()
  try {
    const other = await separate.newPage()
    await other.goto(doc)
    await expect(editor(other)).toHaveText(paragraph)
  } finally { await separate.close() }
  const reset = page.getByRole('button', { name: '초기화', exact: true })
  await reset.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('dialog').getByRole('button', { name: '취소', exact: true })).toBeFocused()
  await page.screenshot({ path: info.outputPath('reset-confirmation.png') })
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(reset).toBeFocused()
  expect(await page.evaluate(key => sessionStorage.getItem(key), draftKey)).toBe(before)
  await page.evaluate(() => {
    document.body.dataset.disposals = '0'
    document.addEventListener('bm:editor-disposed', () => {
      document.body.dataset.disposals = String(Number(document.body.dataset.disposals) + 1)
    })
  })
  for (let step = 0; step < 10; step++) {
    const old = await editor(page).elementHandle()
    await editor(page).fill('반복 편집 ' + step)
    await reset.click()
    await page.getByRole('button', { name: '초안 초기화' }).click()
    await expect(editor(page)).toHaveCount(1)
    await expect(editor(page)).toHaveText(paragraph)
    await expect(page.locator('body')).toHaveAttribute('data-disposals', String(step + 1))
    await old?.evaluate(node => {
      node.textContent = 'stale'
      node.dispatchEvent(new InputEvent('input', { bubbles: true }))
    })
    expect(await page.evaluate(key => sessionStorage.getItem(key), draftKey)).toBeNull()
    await old?.dispose()
  }
})

test('I3-V06 corrupted, cross-engine, quota and reset failure protect original draft', async ({ page, baseURL }, info) => {
  const { doc } = addresses(baseURL)
  await page.goto(doc)
  await expect(editor(page)).toBeEditable()
  await editor(page).fill('before quota')
  const raw = await page.evaluate(key => sessionStorage.getItem(key)!, draftKey)
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = () => { throw new DOMException('Synthetic quota', 'QuotaExceededError') }
    document.addEventListener('restore-storage', () => { Storage.prototype.setItem = original }, { once: true })
  })
  await editor(page).fill('working copy')
  await expect(page.getByRole('alert')).toContainText('저장할 수 없습니다')
  page.once('dialog', dialog => dialog.dismiss())
  await page.getByRole('link', { name: 'Hub로 돌아가기' }).click()
  await expect(editor(page)).toHaveText('working copy')
  expect(await page.evaluate(key => sessionStorage.getItem(key), draftKey)).toBe(raw)
  await page.evaluate(() => document.dispatchEvent(new Event('restore-storage')))
  await page.getByRole('button', { name: '저장 다시 시도' }).click()
  await expect(page.getByRole('status')).toContainText('저장했습니다')
  const wrongEngine = JSON.stringify({ ...JSON.parse(raw), engineId: 'DOC-B' })
  for (const invalid of ['{broken', wrongEngine]) {
    await page.evaluate(({ key, value }) => sessionStorage.setItem(key, value), { key: draftKey, value: invalid })
    await page.reload()
    await expect(page.getByRole('alert')).toContainText('원본을 보존')
    await expect(editor(page)).toHaveAttribute('contenteditable', 'false')
    await expect(editor(page)).toHaveText(paragraph)
    expect(await page.evaluate(key => sessionStorage.getItem(key), draftKey)).toBe(invalid)
  }
  await page.screenshot({ path: info.outputPath('draft-readonly.png') })
  await page.evaluate(() => {
    Storage.prototype.removeItem = () => { throw new DOMException('Synthetic failure', 'SecurityError') }
  })
  await page.getByRole('button', { name: '초기화', exact: true }).click()
  await page.getByRole('button', { name: '초안 초기화' }).click()
  await expect(page.getByRole('alert')).toContainText('초기화할 수 없습니다')
  expect(await page.evaluate(key => sessionStorage.getItem(key), draftKey)).toBe(wrongEngine)
})

test('I3-V06 cached page return restores the saved draft after an acknowledged discard', async ({ page, baseURL }) => {
  const { doc } = addresses(baseURL)
  await page.goto(doc)
  await editor(page).fill('persisted before leaving')
  await expect(page.getByRole('status')).toContainText('저장했습니다')
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Synthetic quota', 'QuotaExceededError') }
  })
  await editor(page).fill('discarded edits')
  await expect(page.getByRole('alert')).toContainText('저장할 수 없습니다')
  await page.evaluate(() => {
    // Dispatch both lifecycle events in the same document to exercise the BFCache branch
    // independently of headless browser cache eligibility.
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expect(editor(page)).toHaveText('persisted before leaving')
  const confirmations: string[] = []
  page.on('dialog', dialog => { confirmations.push(dialog.type()); void dialog.accept() })
  await page.getByRole('link', { name: 'Hub로 돌아가기' }).click()
  await expect(page.getByRole('heading', { name: '문서 비교' })).toBeVisible()
  expect(confirmations).toEqual([])
})

test('I3-V07 five viewports, coarse touch, focus order, native context menu and Chromium IME simulation', async ({ browser, baseURL }, info) => {
  const { hubPort } = addresses(baseURL)
  for (const width of [390, 768, 1024, 1440, 1920]) {
    const context = await browser.newContext(width === 390
      ? { ...devices['Pixel 7'], viewport: { width, height: 820 } } : { viewport: { width, height: 880 } })
    try {
      const page = await context.newPage()
      await page.goto(`http://127.0.0.1:${hubPort}/`)
      await expect(page.getByRole('heading', { name: '문서 비교' })).toBeVisible()
      const control = page.getByRole('link', { name: '편집기 열기' })
      expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(width === 390 ? 44 : 36)
      await page.keyboard.press('Tab')
      await expect(page.getByRole('link', { name: '본문으로 건너뛰기' })).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(page.getByRole('link', { name: '문서 비교', exact: true })).toBeFocused()
      await page.screenshot({ path: info.outputPath(`hub-${width}.png`) })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      await control.click()
      await expect(editor(page)).toHaveText(paragraph)
      const sample = '긴 합성 문서 English tiếng Việt 한국어 ' + '긴문장Khôngngắt'.repeat(25)
      await editor(page).fill(sample)
      await expect(editor(page)).toHaveText(sample.trim())
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      await page.screenshot({ path: info.outputPath(`doc-${width}.png`) })
      if (width === 1440) await exerciseImeAndMenu(page, context)
    } finally { await context.close() }
  }
})

async function exerciseImeAndMenu(page: Page, context: BrowserContext) {
  await editor(page).evaluate(node => {
    window.addEventListener('contextmenu', event => {
      if (event.target instanceof Node && node.contains(event.target)) {
        document.body.dataset.nativeContextMenu = String(!event.defaultPrevented)
      }
    }, { once: true })
  })
  await editor(page).click({ button: 'right' })
  await expect(page.locator('body')).toHaveAttribute('data-native-context-menu', 'true')
  await page.keyboard.press('Escape')
  await editor(page).fill('')
  await editor(page).focus()
  const cdp = await context.newCDPSession(page)
  await cdp.send('Input.imeSetComposition', { text: 'ㅎ', selectionStart: 1, selectionEnd: 1 })
  await cdp.send('Input.imeSetComposition', { text: '한', selectionStart: 1, selectionEnd: 1 })
  await cdp.send('Input.insertText', { text: '한' })
  await expect(editor(page)).toHaveText('한')
  await cdp.detach()
}

test('I3-V06 editor chunk error is recoverable after retry', async ({ page, baseURL }) => {
  const { doc } = addresses(baseURL)
  const chunk = /\/assets\/editor-.*\.js$|\/src\/editor\.tsx(?:\?|$)/
  await page.route(chunk, route => route.abort())
  await page.goto(doc)
  await expect(page.getByRole('alert')).toHaveText('편집기를 불러오지 못했습니다.')
  await expect(editor(page)).toHaveCount(0)
  await page.unroute(chunk)
  await page.getByRole('button', { name: '다시 시도' }).click()
  await expect(editor(page)).toHaveText(paragraph)
})
