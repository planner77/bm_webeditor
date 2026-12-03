import { readBytes, readText, upload } from './support/document-files.mjs'
import { expect, test } from '@playwright/test'
import { getDocANativeCase } from '@bm/fixtures'
import type { Page } from '@playwright/test'
import f06 from '../../packages/fixtures/data/v1/F06/expected.json' with { type: 'json' }
import f02 from '../../packages/fixtures/data/v1/F02/expected.json' with { type: 'json' }
import f12Input from '../../packages/fixtures/data/v1/F12/input.json' with { type: 'json' }
import f12 from '../../packages/fixtures/data/v1/F12/expected.json' with { type: 'json' }

const editor = (page: Page) => page.getByRole('textbox', { name: '문단 편집' })
const files = (page: Page) => page.getByRole('group', { name: '문서 파일' })
const fixture = (filename: string) => 'packages/fixtures/data/v1/F06/' + filename
const saved = (page: Page) => expect(page.locator('[data-feedback-target="status-panel"]')).toContainText('이 탭에 초안을 저장했습니다.')
const url = (base: string | undefined, mode: string, id = 'F06') =>
  'http://127.0.0.1:' + (Number(new URL(base!).port) + 1) + '/?candidate=DOC-A&mode=' + mode + '&case=' + id + '-C01'

async function open(page: Page, base: string | undefined, mode: string, id = 'F06') {
  await page.goto(url(base, mode, id))
  await expect(editor(page)).toBeEditable()
  await page.getByRole('button', { name: '평가 원본 열기' }).click()
  await saved(page)
}

async function exportFile(page: Page, format: string) {
  await files(page).getByRole('combobox').selectOption(format)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    files(page).getByRole('button', { name: '문서 내보내기' }).click(),
  ])
  expect(download.suggestedFilename()).toBe('document.' + format)
  return readText((await download.path())!)
}

async function choose(page: Page, format: string, raw: string) {
  await files(page).getByRole('combobox').selectOption(format)
  await page.locator('input[aria-label="가져올 문서 파일"]').setInputFiles(upload('sample.' + format, 'text/plain', raw))
}

async function apply(page: Page, format: string, raw: string) {
  await choose(page, format, raw)
  await page.getByRole('button', { name: '불러오기 적용' }).click()
  await expect(files(page)).toContainText('문서를 불러왔습니다.')
  await saved(page)
}

const headings = (page: Page) => editor(page).getByRole('heading').evaluateAll(items =>
  items.map(item => [Number(item.tagName.slice(1)), item.textContent]))

for (const mode of ['NATIVE', 'EXTENDED']) {
  test('I20-V02/V03 ' + mode + ' exports F06 JSON and HTML and restores semantic content through confirmation', async ({ page, baseURL }) => {
    await open(page, baseURL, mode)
    const json = await exportFile(page, 'json')
    const original = JSON.parse(json)
    expect(original.mode).toBe(mode)
    expect(original.fixture.caseId).toBe('F06-C01')
    expect(original.revision).toMatch(/^r[1-9]\d*$/)
    const html = await exportFile(page, 'html')
    expect(html).toContain('<blockquote>')
    expect(html).toContain('href="#overview"')
    expect(html).toContain('<strong>굵게</strong>')
    expect(html).toContain('합성 이미지')
    if (mode === 'NATIVE') {
      await expect(files(page).getByRole('option', { name: 'Markdown' })).toBeDisabled()
      await expect(files(page).getByRole('button', { name: '첨부 삽입' })).toHaveCount(0)
    }
    await editor(page).fill('합성 원본 편집')
    await saved(page)
    await choose(page, 'json', json)
    await expect(page.getByRole('dialog', { name: '문서 불러오기' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(editor(page)).toHaveText('합성 원본 편집')
    await expect(files(page).getByRole('button', { name: '문서 불러오기' })).toBeFocused()
    await apply(page, 'json', json)
    expect(await headings(page)).toEqual(f06.headings)
    expect(JSON.parse(await exportFile(page, 'json')).content).toEqual(original.content)
    await page.getByRole('button', { name: '실행 취소' }).click()
    await expect(editor(page)).toHaveText('합성 원본 편집')
    await apply(page, 'html', html)
    expect(await headings(page)).toEqual(f06.headings)
    await expect(editor(page).locator('blockquote')).toHaveText(f06.formats.quote)
    await expect(editor(page).locator('ol > li')).toHaveText(f06.formats['ordered-list'].map(String))
    await expect(editor(page).locator('ul > li')).toHaveText(f06.formats['unordered-list'])
    await expect(editor(page).locator('a[href="#overview"]')).toHaveText('개요')
    await expect(editor(page).locator('u')).toHaveText('밑줄')
    await expect(editor(page).locator('span[style*="color"]')).toHaveText('합성 텍스트')
    const before = (await exportFile(page, 'json'))
    await choose(page, 'json', JSON.stringify({ ...original, schemaVersion: 99 }))
    await expect(files(page).getByRole('alert')).toContainText('문서를 불러올 수 없습니다')
    expect(await exportFile(page, 'json')).toEqual(before)
  })
}

test('I20-V04 imports Markdown lists quotes and literals and roundtrips F06 via hybrid output', async ({ page, baseURL }) => {
  await open(page, baseURL, 'EXTENDED')
  const md = await exportFile(page, 'md')
  expect(md).toContain('<h1')
  await expect(files(page)).toContainText('일부 블록은 HTML로 저장했습니다.')
  await apply(page, 'md', '# 제목\n\n> 합성 인용\n\n- 항목\n  - 하위\n\n\\*문자\\* 및 [문서](#overview)')
  await expect(editor(page).locator('h1')).toHaveText('제목')
  await expect(editor(page).locator('ul ul li')).toHaveText('하위')
  await expect(editor(page).locator('p').last()).toHaveText('*문자* 및 문서')
  await expect(editor(page).locator('a')).toHaveAttribute('href', '#overview')
  const plainMd = await exportFile(page, 'md')
  expect(plainMd).toContain('> 합성 인용')
  await apply(page, 'md', md)
  expect(await headings(page)).toEqual(f06.headings)
  await expect(editor(page).locator('u')).toHaveText('밑줄')
})

async function tableShape(page: Page) {
  return editor(page).locator('tr').evaluateAll(elements => {
    const rows = elements as HTMLTableRowElement[]
    const occupied: string[][] = rows.map(() => [])
    const anchors: [number, number, number, number, string, string][] = []
    rows.forEach((row, r) => {
      let col = 0
      for (const cell of row.cells) {
        while (occupied[r][col]) col++
        anchors.push([r, col, cell.rowSpan, cell.colSpan, cell.textContent ?? '', cell.tagName])
        const address = String.fromCharCode(65 + col) + (r + 1)
        for (let y = r; y < r + cell.rowSpan; y++) {
          for (let x = col; x < col + cell.colSpan; x++) occupied[y][x] = address
        }
        col += cell.colSpan
      }
    })
    return { anchors, topology: occupied.map(row => row.join(' ')) }
  })
}

test('I20-V05 preserves F02 compound table geometry in NATIVE JSON and HTML', async ({ page, baseURL }) => {
  await open(page, baseURL, 'NATIVE', 'F02')
  const expected = await tableShape(page)
  expect(expected.topology).toEqual(f02.topology)
  expect(expected.anchors).toHaveLength(f02.anchors)
  const json = await exportFile(page, 'json')
  const html = await exportFile(page, 'html')
  await editor(page).fill('합성 원본 편집')
  await saved(page)
  await apply(page, 'json', json)
  expect(await tableShape(page)).toEqual(expected)
  await editor(page).fill('합성 HTML 재입력')
  await saved(page)
  await apply(page, 'html', html)
  expect(await tableShape(page)).toEqual(expected)
})

test('I20-V05 reparses F02 compound merges and F12 cached-copy values in Markdown HTML blocks', async ({ page, baseURL }) => {
  await open(page, baseURL, 'EXTENDED', 'F02')
  const geometry = await tableShape(page)
  expect(geometry.topology).toEqual(f02.topology)
  expect(geometry.anchors).toHaveLength(f02.anchors)
  expect(Object.fromEntries(geometry.anchors.map(([r, c, , , text]) =>
    [String.fromCharCode(65 + c) + (r + 1), text]))).toEqual(Object.fromEntries(
      Object.entries(f02.anchorValues).map(([address, value]) => [address, String(value)])))
  expect(geometry.anchors.filter(([r, , , , , tag]) => r < f02.header.rows && tag !== 'TH')).toEqual([])
  const md = await exportFile(page, 'md')
  expect(md).toMatch(/<table[ >]/)
  expect(md).toContain('rowspan=')
  await editor(page).fill('다시 열기')
  await saved(page)
  await apply(page, 'md', md)
  expect(await tableShape(page)).toEqual(geometry)
  const { A1: first, B1: { cached } } = f12Input.revisions.r1
  expect([first, cached]).toEqual(f12.copyR1)
  await apply(page, 'html',
    '<table><tbody><tr><td><p>' + first + '</p></td><td><p>' + cached + '</p></td></tr>' +
    '<tr><td colspan="2"><p>합성 복사 표</p></td></tr></tbody></table>')
  const copied = await exportFile(page, 'md')
  await apply(page, 'md', '# 다른 문서')
  await apply(page, 'md', copied)
  expect((await tableShape(page)).anchors.map(cell => cell.slice(2, 5))).toEqual([[1, 1, String(first)], [1, 1, String(cached)], [1, 2, '합성 복사 표']])
})

test('I20-V06/V07/V08 pastes a decoded PNG and downloads a scoped text attachment after reload', async ({ page, baseURL }) => {
  await page.goto(url(baseURL, 'EXTENDED'))
  await expect(editor(page)).toBeEditable()
  await editor(page).press('End')
  const image = await readBytes(fixture(f06.formats.image))
  await editor(page).evaluate((element, bytes) => {
    const data = new DataTransfer()
    data.items.add(new File([Uint8Array.from(bytes)], 'image.png', { type: 'image/png' }))
    element.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
  }, [...image])
  const img = editor(page).getByRole('img', { name: 'image.png' })
  await expect(img).toHaveJSProperty('naturalWidth', f06.imageSize[0])
  await expect(img).toHaveJSProperty('naturalHeight', f06.imageSize[1])
  await saved(page)
  await editor(page).locator('p').first().click()
  await page.locator('input[aria-label="첨부 삽입 파일"]').setInputFiles(fixture(f06.formats.attachment))
  await expect(editor(page).getByRole('button', { name: 'attachment.txt 다운로드' })).toBeVisible()
  await saved(page)
  const raw = await exportFile(page, 'json')
  expect(raw).toContain('"digest"')
  expect(raw).not.toContain('blob:')
  const blobUrl = await img.getAttribute('src')
  await page.getByRole('button', { name: '실행 취소' }).click()
  await expect(editor(page).getByRole('button', { name: 'attachment.txt 다운로드' })).toHaveCount(0)
  await page.getByRole('button', { name: '다시 실행' }).click()
  await saved(page)
  await page.reload()
  await expect(img).toHaveJSProperty('naturalWidth', f06.imageSize[0])
  expect(await img.getAttribute('src')).not.toBe(blobUrl)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    editor(page).getByRole('button', { name: 'attachment.txt 다운로드' }).click(),
  ])
  expect(await readBytes((await download.path())!)).toEqual(await readBytes(fixture(f06.formats.attachment)))
  await editor(page).locator('p').first().click()
  await page.locator('input[aria-label="이미지 삽입 파일"]').setInputFiles(upload('incomplete.png', 'image/png', image.slice(0, 33)))
  await expect(files(page).getByRole('alert')).toContainText('로컬 파일을 삽입할 수 없습니다')
  await expect(img).toHaveCount(1)
  const context = await page.context().newPage()
  await context.goto(url(baseURL, 'EXTENDED'))
  await expect(editor(context)).toBeEditable()
  await choose(context, 'json', raw)
  await expect(files(context).getByRole('alert')).toContainText('문서를 불러올 수 없습니다')
  await context.close()
})

test('I20-V08 preserves a last saved draft when its local asset is missing and resets only after confirmation', async ({ page, baseURL }) => {
  await page.goto(url(baseURL, 'EXTENDED'))
  await expect(editor(page)).toBeEditable()
  await editor(page).press('Home')
  await page.locator('input[aria-label="첨부 삽입 파일"]').setInputFiles(fixture(f06.formats.attachment))
  await expect(editor(page).getByRole('button', { name: 'attachment.txt 다운로드' })).toBeVisible()
  await saved(page)
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const opening = indexedDB.open('bm-doc-a-extended-v1')
    opening.onerror = () => reject(opening.error)
    opening.onsuccess = () => {
      const db = opening.result
      const transaction = db.transaction('assets', 'readwrite')
      transaction.objectStore('assets').clear()
      transaction.oncomplete = () => { db.close(); resolve() }
      transaction.onabort = () => { db.close(); reject(transaction.error) }
    }
  }))
  await page.reload()
  await expect(editor(page)).not.toBeEditable()
  await expect(page.locator('[data-feedback-target="status-panel"]')).toContainText('저장된 원본을 보존했습니다.')
  await page.getByRole('button', { name: '초기화', exact: true }).click()
  await page.getByRole('button', { name: '초안 초기화' }).click()
  await expect(editor(page)).toBeEditable()
  await expect(editor(page)).toHaveText(f06.paragraph)
})

test('I20-V09/V10 rejects unsafe document URLs and keeps keyboard composition and read-only state', async ({ page, baseURL }, info) => {
  await page.goto(url(baseURL, 'EXTENDED'))
  await expect(editor(page)).toBeEditable()
  const original = await exportFile(page, 'json')
  for (const [format, raw] of [
    ['html', '<p><a href="https://example.invalid/">링크</a></p>'],
    ['md', '![외부 이미지](https://example.invalid/fixture.png)'],
    ['html', '<p style="background-color: url(https://example.invalid/fixture.png)">합성</p>'],
  ]) {
    await choose(page, format, raw)
    await expect(files(page).getByRole('alert')).toContainText('문서를 불러올 수 없습니다')
  }
  expect(await exportFile(page, 'json')).toEqual(original)
  for (const width of [390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 850 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  await choose(page, 'html', '<h2>합성 미리보기</h2><p>한국어, English, tiếng Việt</p>')
  await expect(page.getByRole('dialog', { name: '문서 불러오기' })).toBeVisible()
  await info.attach('document-import-dialog', { body: await page.screenshot(), contentType: 'image/png' })
  await page.keyboard.press('Escape')
  await editor(page).dispatchEvent('compositionstart')
  await expect(files(page).getByRole('button', { name: '문서 내보내기' })).toBeDisabled()
  await editor(page).dispatchEvent('compositionend')
  await expect(files(page).getByRole('button', { name: '문서 내보내기' })).toBeEnabled()
  await page.getByRole('button', { name: '읽기 모드' }).click()
  await expect(files(page).getByRole('button', { name: '문서 불러오기' })).toBeDisabled()
  expect(await exportFile(page, 'json')).toEqual(original)
})

test('I20-V08 migrates a v1 draft and preserves it across an aborted asset write', async ({ page, baseURL }) => {
  const origin = new URL(url(baseURL, 'EXTENDED')).origin
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.name))
  const setup = origin + '/issue-20-local-setup'
  await page.route(setup, route => route.fulfill({ contentType: 'text/html', body: '<p>IndexedDB fixture</p>' }))
  await page.goto(setup)
  const fixtureRef = getDocANativeCase('F06-C01')!
  await page.evaluate(({ caseId, fixtureVersion, hash }) => new Promise<void>((resolve, reject) => {
    const id = '22222222-2222-4222-8222-222222222222'
    sessionStorage.setItem('bm-draft:extended:tab:v1', id)
    const opening = indexedDB.open('bm-doc-a-extended-v1', 1)
    opening.onerror = () => reject(opening.error)
    opening.onupgradeneeded = () => opening.result.createObjectStore('drafts').put({
      revision: 2, raw: JSON.stringify({
        schemaVersion: 1, kind: 'document', engineId: 'DOC-A', engineVersion: '3.35.1', mode: 'EXTENDED',
        revision: 'r2', fixture: { caseId, fixtureVersion, hash },
        content: { type: 'doc', content: [{ type: 'paragraph', attrs: { textAlign: null },
          content: [{ type: 'text', text: '이전 형식 합성 초안' }] }] },
      }),
    }, [id, 'bm-draft', 'v1', 'DOC-A', 'EXTENDED', caseId, fixtureVersion, hash].join(':'))
    opening.onsuccess = () => { opening.result.close(); resolve() }
  }), fixtureRef)
  await page.goto(url(baseURL, 'EXTENDED'))
  await expect(editor(page)).toHaveText('이전 형식 합성 초안')
  const before = await exportFile(page, 'json')
  await page.evaluate(() => {
    const add = IDBObjectStore.prototype.add
    IDBObjectStore.prototype.add = function (value: unknown, key?: IDBValidKey) {
      if (this.name === 'assets') {
        IDBObjectStore.prototype.add = add
        const request = add.call(this, value, key)
        this.transaction.abort()
        return request
      }
      return add.call(this, value, key)
    }
  })
  await editor(page).locator('p').click()
  await page.locator('input[aria-label="첨부 삽입 파일"]').setInputFiles(fixture(f06.formats.attachment))
  await expect(files(page).getByRole('alert')).toContainText('로컬 파일을 삽입할 수 없습니다')
  expect(await exportFile(page, 'json')).toEqual(before)
  await page.reload()
  await expect(editor(page)).toHaveText('이전 형식 합성 초안')
  expect(await exportFile(page, 'json')).toEqual(before)
  expect(errors).toEqual([])
})
