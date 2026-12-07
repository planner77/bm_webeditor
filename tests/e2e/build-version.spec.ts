import { devices, expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import product from '../../package.json' with { type: 'json' }
import editor from '../../apps/doc-tiptap/package.json' with { type: 'json' }

const endpoint = '/api/feedback/v1/build-info'
const productLabel = 'v' + product.version
const extended = '/?candidate=DOC-A&mode=EXTENDED&case=F06-C01'
const trigger = (page: Page) => page.getByRole('button', { name: /^빌드 정보 \(/ })
const details = (page: Page) => page.getByRole('dialog', { name: '빌드 정보' })
const editorUrl = (baseURL: string) => 'http://127.0.0.1:' + (Number(new URL(baseURL).port) + 1)
const row = (page: Page, name: string) => details(page).locator('dt').getByText(name, { exact: true }).locator('xpath=following-sibling::dd[1]')

test('I32-V04 shows verified product and engine identity across Hub, DOC-A and unavailable routes', async ({ page, baseURL }) => {
  const doc = editorUrl(baseURL!)
  const dev = new URL(baseURL!).port === '5173'
  for (const [url, engine] of [
    ['/', '해당 없음'], ['/document?candidate=DOC-B', '해당 없음'], ['/sheet?candidate=SHEET-A', '해당 없음'],
    ['/sheet?candidate=SHEET-B', '해당 없음'], ['/integration', '해당 없음'], ['/results', '해당 없음'],
    ['/invalid', '해당 없음'], [doc, editor.dependencies['@tiptap/core']],
    [doc + extended, editor.dependencies['@tiptap/core']], [doc + '/?case=invalid', editor.dependencies['@tiptap/core']],
  ]) {
    await page.goto(url)
    if (url === doc || url === doc + extended) await expect(page.locator('.tiptap')).toBeVisible()
    await expect(trigger(page)).toHaveText(productLabel)
    await expect(page.locator('main')).not.toContainText(productLabel)
    await expect(details(page)).toBeHidden()
    await trigger(page).click()
    await expect(row(page, '제품 버전')).toHaveText(product.version)
    await expect(row(page, '엔진 패키지')).toHaveText(engine)
    await expect(row(page, '빌드 모드')).toHaveText(dev ? 'development' : 'production')
    await expect(row(page, '소스 리비전')).toHaveText(dev ? 'UNKNOWN' : /^(?:UNKNOWN|[a-f0-9]{40})$/)
  }
  const editorChunk = /\/(?:src\/editor\.tsx|assets\/editor-[^/]+\.js)(?:\?|$)/
  let failEditor: () => void = () => {}
  const broken = new Promise<void>(resolve => { failEditor = resolve })
  await page.route(editorChunk, async route => { await broken; await route.abort() })
  try {
    await page.goto(doc, { waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('status')).toHaveText('편집기를 여는 중입니다.')
    await expect(trigger(page)).toHaveText(productLabel)
    await trigger(page).click()
    await expect(row(page, '엔진 패키지')).toHaveText(editor.dependencies['@tiptap/core'])
  } finally { failEditor() }
  await expect(page.getByRole('heading', { name: '편집기를 열 수 없습니다' })).toBeVisible()
  await expect(trigger(page)).toHaveText(productLabel)
})

test('I32-V05 fits five viewport widths with keyboard dismissal, visible focus and long revision text', async ({ browser, baseURL }, info) => {
  const doc = editorUrl(baseURL!)
  for (const width of [390, 768, 1024, 1440, 1920]) {
    const context = await browser.newContext({ ...(width === 390 ? devices['Pixel 7'] : {}), viewport: { width, height: 900 } })
    try {
      const page = await context.newPage()
      for (const [app, url] of [['hub', baseURL!], ['native', doc], ['extended', doc + extended]]) {
        await page.goto(url)
        await expect(trigger(page)).toHaveText(productLabel)
        if (app !== 'hub') {
          const editorSurface = page.locator('.tiptap')
          await expect(editorSurface).toBeVisible()
        }
        await page.screenshot({ path: info.outputPath('after-' + app + '-' + width + '.png') })
        const element = (await trigger(page).boundingBox())!
        expect(element.height).toBeGreaterThanOrEqual(width === 390 ? 44 : 36)
        for (let tab = 0; tab < 10 && !await trigger(page).evaluate(node => node === document.activeElement); tab++) {
          await page.keyboard.press('Tab')
        }
        await expect(trigger(page)).toBeFocused()
        expect(await trigger(page).evaluate(node => getComputedStyle(node).outlineStyle)).toBe('solid')
        await page.keyboard.press(width === 390 ? 'Space' : 'Enter')
        await expect(details(page)).toBeVisible()
        await expect(details(page).getByRole('button', { name: '닫기' })).toBeFocused()
        await page.screenshot({ path: info.outputPath('details-' + app + '-' + width + '.png') })
        if (!/^[a-f0-9]{40}$/.test(await row(page, '소스 리비전').innerText())) {
          // Exercise wrapping even when an isolated runner build correctly reports UNKNOWN.
          await row(page, '소스 리비전').locator('code').evaluate(node => { node.textContent = '123456789a'.repeat(4) })
        }
        const bounds = (await details(page).boundingBox())!
        expect(bounds.y).toBeGreaterThanOrEqual(element.y + element.height)
        expect(bounds.x).toBeGreaterThanOrEqual(0)
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width)
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
        expect(await details(page).evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true)
        if (width === 390) {
          const ratios = await page.evaluate(() => {
            const luminance = (color: string) => {
              const channels = color.match(/\d+/g)!.slice(0, 3).map(channel => {
                const value = Number(channel) / 255
                return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
              })
              return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
            }
            const contrast = (node: Element, surface: Element) => {
              const text = luminance(getComputedStyle(node).color)
              const background = luminance(getComputedStyle(surface).backgroundColor)
              return (Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05)
            }
            const button = document.querySelector('.build-version-trigger')!
            const panel = document.querySelector('.build-version-panel')!
            return [contrast(button, button), contrast(panel.querySelector('dt')!, panel), contrast(panel.querySelector('dd')!, panel)]
          })
          for (const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(4.5)
        }
        await page.keyboard.press('Escape')
        await expect(details(page)).toBeHidden()
        await expect(trigger(page)).toBeFocused()
      }
    } finally { await context.close() }
  }
})

test('I32-V03/I32-V06 stale or unavailable identity leaves the editor and undo usable', async ({ page, baseURL }) => {
  const doc = editorUrl(baseURL!)
  for (const failure of ['missing', 'invalid', 'stale']) {
    await page.route('**' + endpoint, async route => {
      if (failure === 'missing') return route.fulfill({ status: 503, json: { code: 'UNKNOWN' } })
      if (failure === 'invalid') return route.fulfill({ json: { productVersion: product.version } })
      const response = await route.fetch()
      const body = await response.json()
      return route.fulfill({ json: { ...body, sourceRevision: 'b'.repeat(40) } })
    })
    await page.goto(doc)
    await expect(page.locator('.tiptap')).toBeVisible()
    await expect(trigger(page)).toHaveText('버전 확인 불가')
    await trigger(page).click()
    await expect(row(page, '소스 리비전')).toHaveText('UNKNOWN')
    await details(page).getByRole('button', { name: '닫기' }).click()
    await expect(details(page)).toBeHidden()
    const surface = page.locator('.tiptap')
    const original = await surface.innerText()
    await surface.press('End')
    await page.keyboard.type(' synthetic')
    await expect(surface).toContainText('synthetic')
    await surface.press('Control+z')
    await expect(surface).toHaveText(original)
    await page.unroute('**' + endpoint)
  }
})

test('I32-V07 exposes only the fixed read-only no-store same-origin identity route', async ({ page, baseURL, request }) => {
  const response = page.waitForResponse(candidate => candidate.url().endsWith(endpoint))
  await page.goto('/')
  const read = await response
  expect(read.ok()).toBe(true)
  expect(read.headers()['cache-control']).toBe('no-store')
  expect(read.headers()['x-content-type-options']).toBe('nosniff')
  expect((await read.request().allHeaders()).cookie).toBeUndefined()
  expect((await read.request().allHeaders())['x-bm-feedback']).toBeUndefined()
  expect(Object.keys(await read.json()).sort()).toEqual(
    ['app', 'buildMode', 'engineVersion', 'productVersion', 'schemaVersion', 'sourceRevision'])
  const sameOrigin = { 'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'cors', 'sec-fetch-dest': 'empty' }
  for (const [path, method, headers] of [
    [endpoint, 'GET', { ...sameOrigin, origin: 'https://fixture.invalid' }],
    [endpoint, 'GET', { ...sameOrigin, 'x-forwarded-host': 'fixture.invalid' }],
    [endpoint, 'GET', { ...sameOrigin, 'sec-fetch-site': 'cross-site' }],
    [endpoint, 'POST', { ...sameOrigin, origin: baseURL! }],
    [endpoint + '?unwanted=1', 'GET', sameOrigin],
    [endpoint.replace('build-info', '%62uild-info'), 'GET', sameOrigin],
  ] as const) {
    const rejected = await request.fetch(new URL(path, baseURL!).href, { method, headers })
    expect([400, 403]).toContain(rejected.status())
  }
})
