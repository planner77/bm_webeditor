import { devices, expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { browserRegistration } from './support/feedback-registration.mjs'

const dialog = (page: Page) => page.getByRole('dialog', { name: '피드백 작성' })
const history = (page: Page) => page.getByRole('dialog', { name: '피드백 내역' })
const editor = (page: Page) => page.getByRole('textbox', { name: '문단 편집' })
const docUrl = (baseURL: string) => 'http://127.0.0.1:' + (Number(new URL(baseURL).port) + 1) + '/'

test('I6-V05 resolves all common pages and four admitted logical shells using the real UI', async ({ page }) => {
  const paths = [
    ['/document?candidate=DOC-A', '문서 비교 / 후보 영역 / Tiptap'],
    ['/document?candidate=DOC-B', '문서 비교 / 후보 영역 / CKEditor 5'],
    ['/sheet?candidate=SHEET-A', '시트 비교 / 후보 영역 / Univer Sheets'],
    ['/sheet?candidate=SHEET-B', '시트 비교 / 후보 영역 / FortuneSheet'],
    ['/integration', '통합 비교 / 조합 목록'], ['/results', '결과 / 평가 결과'],
  ]
  for (const [url, name] of paths) {
    await page.goto(url)
    await page.getByRole('button', { name: '구성 요소 피드백' }).focus()
    await page.keyboard.press('Shift+F10')
    await expect(page.getByRole('menuitem', { name: '이 구성 요소 피드백' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dialog(page).getByText(name, { exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: '구성 요소 피드백' })).toBeFocused()
    if (/DOC-B|SHEET/.test(url)) await expect(page.getByRole('link', { name: '편집기 열기' })).toHaveCount(0)
  }
  await page.goto('/unknown')
  await page.getByRole('button', { name: '페이지 피드백' }).click()
  await expect(dialog(page).getByText('주소 오류', { exact: true })).toBeVisible()
})

test('I6-V05 previews, approves, restores across origins, edits, and cancels a local queue entry', async ({ page, baseURL }, info) => {
  await page.goto('/results')
  await page.getByRole('button', { name: '피드백 내역' }).click()
  await expect(history(page)).toBeVisible()
  await history(page).getByRole('button', { name: '닫기' }).click()
  await page.getByRole('region', { name: '평가 결과' }).click({ button: 'right', position: { x: 10, y: 10 } })
  await page.getByRole('menuitem', { name: '이 구성 요소 피드백' }).click()
  await dialog(page).getByLabel('유형').selectOption('BUG')
  const title = 'Queue roundtrip ' + new URL(baseURL!).port + ' ' + Date.now()
  await dialog(page).getByLabel('제목').fill(title)
  await dialog(page).getByLabel('내용', { exact: true }).fill('합성 English tiếng Việt <strong>literal</strong>')
  await dialog(page).getByRole('button', { name: '공개 미리보기' }).click()
  const approve = dialog(page).getByRole('button', { name: '등록 요청', exact: true })
  await expect(approve).toBeDisabled()
  await dialog(page).getByText('전체 공개 데이터').click()
  const canonicalDetails = dialog(page).locator('details').filter({ hasText: '전체 공개 데이터' })
  const canonical = JSON.parse(await canonicalDetails.locator('pre').textContent() ?? '')
  expect(canonical).toMatchObject({ repository: 'planner77/bm_webeditor', title, kind: 'BUG',
    target: { targetScope: 'COMPONENT', pageKey: 'results', componentKey: 'result-panel' } })
  expect(canonical.description).toContain('<strong>literal</strong>')
  await dialog(page).getByRole('checkbox').check()
  await dialog(page).getByLabel('제목').fill(title + ' edited')
  await expect(approve).toHaveCount(0)
  await dialog(page).getByRole('button', { name: '공개 미리보기' }).click()
  await expect(approve).toBeDisabled()
  await dialog(page).getByRole('checkbox').check()
  await page.screenshot({ path: info.outputPath('public-preview.png') })
  await approve.click()
  await expect(history(page).getByText(title + ' edited', { exact: true })).toBeVisible()
  const queued = history(page).getByRole('listitem').filter({ hasText: title + ' edited' })
  await expect(queued.getByText(/로컬 등록 대기/)).toBeVisible()
  await expect(queued.getByRole('link', { name: 'GitHub Issue 열기' })).toHaveCount(0)
  await page.goto(docUrl(baseURL!))
  await expect(editor(page)).toBeVisible()
  await page.getByRole('button', { name: '피드백 내역' }).click()
  let row = history(page).getByRole('listitem').filter({ hasText: title + ' edited' })
  await expect(row).toBeVisible()
  await row.getByRole('button', { name: '수정' }).click()
  await dialog(page).getByLabel('제목').fill(title + ' revised')
  await dialog(page).getByRole('button', { name: '초안 저장' }).click()
  await expect(dialog(page).getByText('로컬 초안을 저장했습니다.')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: '피드백 내역' }).click()
  row = history(page).getByRole('listitem').filter({ hasText: title + ' revised' })
  await expect(row).toBeVisible()
  await history(page).getByLabel('상태').selectOption('DRAFT')
  await expect(row).toBeVisible()
  page.once('dialog', popup => popup.accept())
  await row.getByRole('button', { name: '요청 취소' }).click()
  await expect(row).toHaveCount(0)
  await history(page).getByLabel('상태').selectOption('CANCELLED')
  await expect(row.getByText(/취소됨/)).toBeVisible()
})

test('I6-V06 preserves editor native menu, preexisting selection, undo and synthetic IME', async ({ page, baseURL }) => {
  await page.goto(docUrl(baseURL!))
  const content = editor(page)
  await content.fill('합성 편집 내용')
  await content.evaluate(node => {
    node.addEventListener('contextmenu', event => queueMicrotask(() => {
      node.setAttribute('data-native-menu', String(!event.defaultPrevented))
    }), { once: true })
  })
  await content.click({ button: 'right' })
  await expect(content).toHaveAttribute('data-native-menu', 'true')
  await expect(page.getByRole('menu', { name: '피드백' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await content.selectText()
  const selection = await page.evaluate(() => window.getSelection()?.toString())
  const scroll = await page.evaluate(() => window.scrollY)
  await page.getByRole('button', { name: '구성 요소 피드백' }).click()
  await page.getByRole('menuitem', { name: '이 구성 요소 피드백' }).click()
  await expect(dialog(page).getByText(/문서 편집기 \/ 문단 편집 영역/)).toBeVisible()
  await page.keyboard.press('Escape')
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(selection)
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll)
  await expect(page.getByRole('button', { name: '구성 요소 피드백' })).toBeFocused()
  await content.focus()
  await page.keyboard.press('Control+z')
  await expect(content).not.toHaveText('합성 편집 내용')
  await page.keyboard.press('Control+Shift+z')
  await expect(content).toHaveText('합성 편집 내용')
  await content.evaluate(node => {
    node.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
  })
  await content.press('Shift+F10')
  await expect(dialog(page)).toHaveCount(0)
  await content.evaluate(node => node.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })))
  await content.fill('합성 복사')
  await content.press('Control+a')
  await content.press('Control+c')
  await content.press('End')
  await content.press('Control+v')
  await expect(content).toHaveText('합성 복사합성 복사')
  await expect(page.getByRole('menu', { name: '피드백' })).toHaveCount(0)
})

test('I6-V07 fits the five required viewports and restores keyboard or touch focus', async ({ browser, baseURL }, info) => {
  for (const width of [390, 768, 1024, 1440, 1920]) {
    const context = await browser.newContext(width === 390 ? { ...devices['Pixel 7'], viewport: { width, height: 820 } } :
      { viewport: { width, height: 880 } })
    try {
      const page = await context.newPage()
      await page.goto(baseURL!)
      const button = page.getByRole('button', { name: '구성 요소 피드백' })
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(width === 390 ? 44 : 36)
      if (width === 390) await button.tap()
      else { await button.focus(); await page.keyboard.press('Shift+F10') }
      await page.getByRole('menuitem', { name: '이 구성 요소 피드백' }).click()
      await dialog(page).getByLabel('제목').fill('합성 제목 English tiếng Việt ' + '가나다'.repeat(25))
      await dialog(page).getByLabel('내용', { exact: true }).fill('KhôngngắtEnglish한국어'.repeat(80))
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      const box = (await dialog(page).boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(width)
      for (let i = 0; i < 8; i++) {
        await page.keyboard.press('Tab')
        expect(await page.evaluate(() => document.activeElement === document.body || Boolean(document.activeElement?.closest('dialog')))).toBe(true)
      }
      await page.screenshot({ path: info.outputPath(`feedback-${width}.png`) })
      page.once('dialog', popup => popup.accept())
      await page.keyboard.press('Escape')
      await expect(button).toBeFocused()
    } finally { await context.close() }
  }
})

test('I6-V08 keeps private surface markers out and retains typed feedback across a storage error', async ({ page, baseURL }) => {
  await page.goto(docUrl(baseURL!))
  const marker = 'PRIVATE_SYNTHETIC_EDITOR_SENTINEL_617'
  for (const path of ['/.local/feedback/queue.sqlite', '/%2elocal/feedback/queue.sqlite', '/@fs/example/.local/feedback/queue.sqlite']) {
    const hidden = await page.request.get(path)
    expect(hidden.status()).toBe(404)
    expect(await hidden.json()).toEqual({ code: 'NOT_FOUND' })
  }
  const requests: { url: string; body: string }[] = []
  page.on('request', request => requests.push({ url: request.url(), body: request.postData() ?? '' }))
  await editor(page).fill(marker)
  await editor(page).evaluate((node, value) => {
    const transfer = new DataTransfer()
    transfer.setData('text/plain', value)
    node.dispatchEvent(new ClipboardEvent('copy', { clipboardData: transfer, bubbles: true }))
  }, marker)
  await page.getByRole('button', { name: '페이지 피드백' }).click()
  await dialog(page).getByLabel('제목').fill('Privacy synthetic')
  await dialog(page).getByLabel('내용', { exact: true }).fill('Manual content')
  const route = '**/api/feedback/v1/drafts'
  await page.route(route, handler => handler.fulfill({ status: 503, contentType: 'application/json', body: '{"code":"STORAGE"}' }))
  await dialog(page).getByRole('button', { name: '공개 미리보기' }).click()
  await expect(dialog(page).getByRole('alert')).toContainText('입력을 유지했습니다')
  await expect(dialog(page).getByLabel('제목')).toHaveValue('Privacy synthetic')
  await page.unroute(route)
  await dialog(page).getByRole('button', { name: '공개 미리보기' }).click()
  await dialog(page).getByText('전체 공개 데이터').click()
  const generated = dialog(page).getByRole('region', { name: '공개 미리보기' }).locator('pre')
  await expect(generated).toHaveCount(2)
  for (const view of await generated.all()) await expect(view).not.toContainText(marker)
  expect(requests.every(({ url, body }) => new URL(url).hostname === '127.0.0.1' && !body.includes(marker))).toBe(true)
})

test('I7-V08 shows processing, redacted uncertainty and an exact simulated receipt through the real browser', async ({ page }, info) => {
  const title = 'Synthetic registration lifecycle ' + Date.now()
  await page.goto('/results')
  await page.getByRole('button', { name: '페이지 피드백' }).click()
  await dialog(page).getByLabel('제목').fill(title)
  await dialog(page).getByLabel('내용', { exact: true }).fill('합성 공개용 내역')
  await dialog(page).getByRole('button', { name: '공개 미리보기' }).click()
  const details = dialog(page).locator('details').filter({ hasText: 'GitHub에 표시될 제목 및 본문' })
  await details.locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(details.getByText('[개선] 결과: ' + title, { exact: true })).toBeVisible()
  await expect(details.locator('pre')).toContainText('합성 공개용 내역')
  await dialog(page).getByRole('checkbox').check()
  await dialog(page).getByRole('button', { name: '등록 요청', exact: true }).click()
  const row = history(page).getByRole('listitem').filter({ hasText: title })
  const link = row.getByRole('link', { name: 'GitHub Issue 열기' })
  await expect(row).toContainText('로컬 등록 대기')
  await expect(link).toHaveCount(0)
  const scenario = browserRegistration(title)
  const refresh = async () => {
    await history(page).getByRole('button', { name: '닫기' }).click()
    await page.getByRole('button', { name: '피드백 내역' }).click()
  }
  try {
    scenario.hold()
    await refresh()
    await expect(row).toContainText('처리 중')
    await expect(link).toHaveCount(0)
    scenario.lose()
    await refresh()
    await expect(row).toContainText('등록 확인 필요')
    await expect(row.getByText('원격 응답 확인이 필요합니다.')).toBeVisible()
    await expect(row.getByRole('button')).toHaveCount(0)
    await expect(link).toHaveCount(0)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.screenshot({ path: info.outputPath('synthetic-registration-unknown.png') })
    scenario.reconcile()
    await refresh()
    await expect(row).toContainText('등록됨')
    await expect(link).toHaveAttribute('href', 'https://github.com/planner77/bm_webeditor/issues/123456')
    expect(scenario.writes()).toBe(1)
    await page.screenshot({ path: info.outputPath('synthetic-registration-receipt.png') })
  } finally {
    scenario.close()
  }
})
