import { expect, test } from '@playwright/test'
import type { Page, TestInfo } from '@playwright/test'
import { readText, upload } from './support/document-files.mjs'
import { inspectPrintedDocument, renderPrintedPage } from './support/printed-document.mjs'
import f02 from '../../packages/fixtures/data/v1/F02/expected.json' with { type: 'json' }
import f02Input from '../../packages/fixtures/data/v1/F02/input.json' with { type: 'json' }
import f06 from '../../packages/fixtures/data/v1/F06/expected.json' with { type: 'json' }
import f11 from '../../packages/fixtures/data/v1/F11/input.json' with { type: 'json' }
import f12 from '../../packages/fixtures/data/v1/F12/expected.json' with { type: 'json' }
import f12Input from '../../packages/fixtures/data/v1/F12/input.json' with { type: 'json' }

const editor = (page: Page) => page.getByRole('textbox', { name: '문단 편집' })
const controls = (page: Page) => page.getByRole('group', { name: '문서 출력 및 발표' })
const modal = (page: Page) => page.getByRole('dialog', { name: '문서 출력 및 발표' })
const frame = (page: Page) => modal(page).locator('iframe').contentFrame()
const print = (page: Page) => modal(page).getByRole('button', { name: '인쇄 / PDF 저장' })
const saved = (page: Page) => expect(page.locator('[data-feedback-target="status-panel"]')).toContainText('이 탭에 초안을 저장했습니다.')

async function open(page: Page, base: string | undefined, id: string, mode = 'EXTENDED') {
  const origin = 'http://127.0.0.1:' + (Number(new URL(base!).port) + 1)
  await page.goto(origin + '/?candidate=DOC-A&mode=' + mode + '&case=' + id + '-C01')
  await expect(editor(page)).toBeEditable()
  await page.getByRole('button', { name: '평가 원본 열기' }).click()
  await saved(page)
}

async function preview(page: Page) {
  await controls(page).getByRole('button', { name: '출력 · 발표' }).click()
  await expect(print(page)).toBeEnabled()
}

async function fromPreview(page: Page, info: TestInfo, filename: string) {
  const html = await modal(page).locator('iframe').getAttribute('srcdoc')
  expect(html).toContain('default-src')
  const standalone = await page.context().newPage()
  try {
    const url = new URL('/__test__/document-output', page.url()).href
    await standalone.route(url, route => route.fulfill({ contentType: 'text/html; charset=utf-8', body: html! }))
    await standalone.goto(url)
    await expect(standalone.locator('section').first()).toHaveClass('output-page')
    await standalone.evaluate(() => document.fonts.ready.then(() => true))
    const css = await standalone.evaluate(() => document.styleSheets.length)
    expect(css).toBe(1)
    const path = info.outputPath(filename + '.pdf')
    await standalone.pdf({ path, preferCSSPageSize: true, printBackground: true, tagged: true })
    await info.attach(filename, { path, contentType: 'application/pdf' })
    return { path, result: inspectPrintedDocument(path) }
  } finally { await standalone.close() }
}

async function snapshot(page: Page) {
  const files = page.getByRole('group', { name: '문서 파일' })
  await files.getByRole('combobox').selectOption('json')
  const [download] = await Promise.all([page.waitForEvent('download'),
    files.getByRole('button', { name: '문서 내보내기' }).click()])
  return readText((await download.path())!)
}

test('I22-V01 observes NATIVE Chromium PDF and keeps output controls EXTENDED only', async ({ page, baseURL }, info) => {
  await open(page, baseURL, 'F06', 'NATIVE')
  await expect(controls(page)).toHaveCount(0)
  const path = info.outputPath('f06-native-browser.pdf')
  await page.pdf({ path, format: 'A4', printBackground: true })
  const pdf = inspectPrintedDocument(path)
  expect(pdf.pages.length).toBeGreaterThan(0)
  expect(pdf.text).toContain('English')
  expect(pdf.fonts.length).toBeGreaterThan(0)
  await info.attach('native-browser-pdf', { path, contentType: 'application/pdf' })
  await info.attach('native-observation', { body: JSON.stringify({
    pages: pdf.pages.length, selectableText: pdf.text.includes('English'),
    imageObjects: pdf.images, editorChromeIncluded: pdf.text.includes('BM Web Editor'), fonts: pdf.fonts,
  }), contentType: 'application/json' })
})

test('I22-V03/I22-V04 prints F06 headings and F12 cached values from the vetted preview', async ({ page, baseURL }, info) => {
  await open(page, baseURL, 'F06')
  await editor(page).locator('p').first().click()
  await page.locator('input[aria-label="첨부 삽입 파일"]').setInputFiles('packages/fixtures/data/v1/F06/attachment.txt')
  await expect(editor(page).getByRole('button', { name: 'attachment.txt 다운로드' })).toBeVisible()
  await saved(page)
  const original = await snapshot(page)
  await preview(page)
  await expect(frame(page).locator('h1,h2,h3,h4,h5,h6')).toHaveText(f06.headings.map(([, label]) => String(label)))
  await expect(frame(page).locator('blockquote')).toHaveText(f06.formats.quote)
  await expect(frame(page).locator('a[href], img, [contenteditable], script, form')).toHaveCount(0)
  await expect(frame(page).locator('body')).toContainText('첨부 파일 필요: attachment.txt')
  await expect(modal(page)).toContainText('이미지·로컬 파일 미포함 2건')
  const breakInput = modal(page).getByRole('combobox', { name: '페이지 경계 추가' })
  await breakInput.selectOption({ label: (await breakInput.getByRole('option', { name: /설명/ }).textContent())! })
  await expect(print(page)).toBeEnabled()
  await frame(page).locator('body').evaluate(element => {
    const win = element.ownerDocument.defaultView!
    win.print = () => { element.dataset.printRequested = 'true' }
  })
  await print(page).click()
  await expect(frame(page).locator('body')).toHaveAttribute('data-print-requested', 'true')
  const { path, result } = await fromPreview(page, info, 'f06-extended')
  expect(result.pages).toHaveLength(2)
  expect(result.pages[0].width).toBeCloseTo(595, -1)
  expect(result.pages[0].height).toBeCloseTo(842, -1)
  expect(result.pages[0].words.map(word => word.value)).toContain('개요')
  expect(result.pages[1].words.map(word => word.value)).toContain('설명')
  expect(result.text).toContain('한국어, English, tiếng Việt.')
  expect(result.text).toContain('합성 인용')
  expect(result.images).toBe(0)
  expect(result.fonts.some(line => /yes\s+yes\s+yes/.test(line))).toBe(true)
  expect(result.pages.every(p => p.words.every(w => w.left >= 32 && w.right <= p.width - 32 &&
    w.top >= 32 && w.bottom <= p.height - 32))).toBe(true)
  await info.attach('f06-rendered-page-2', { path: renderPrintedPage(path, 2, info.outputPath('f06-page-2')), contentType: 'image/png' })
  await page.keyboard.press('Escape')
  await expect(controls(page).getByRole('button')).toBeFocused()
  expect(await snapshot(page)).toBe(original)
  await page.getByRole('button', { name: '실행 취소' }).click()
  await expect(editor(page).getByRole('button', { name: 'attachment.txt 다운로드' })).toHaveCount(0)
  await page.getByRole('button', { name: '다시 실행' }).click()
  await expect(editor(page).getByRole('button', { name: 'attachment.txt 다운로드' })).toBeVisible()
  await saved(page)

  const { A1: value, B1: { cached } } = f12Input.revisions.r1
  const tools = page.getByRole('group', { name: '문서 파일' })
  await tools.getByRole('combobox').selectOption('html')
  await page.locator('input[aria-label="가져올 문서 파일"]').setInputFiles(upload('cached.html', 'text/html',
    '<table><tbody><tr><td>Cached A ' + value + '</td><td>Cached B ' + cached +
    '</td></tr><tr><td colspan="2">F12 cached copy</td></tr></tbody></table>'))
  await page.getByRole('button', { name: '불러오기 적용' }).click()
  await saved(page)
  await preview(page)
  await expect(frame(page).locator('td[colspan="2"]')).toHaveText('F12 cached copy')
  const cachedPdf = (await fromPreview(page, info, 'f12-cached')).result
  expect([value, cached]).toEqual(f12.copyR1)
  expect(cachedPdf.text).toContain('Cached A 2')
  expect(cachedPdf.text).toContain('Cached B 4')
  expect(cachedPdf.text).not.toContain(f12Input.revisions.r1.B1.formula)
  await info.attach('pdf-observation', { body: JSON.stringify({
    f06: { pages: result.pages.map(({ width, height }) => ({ width, height })), fonts: result.fonts, hash: result.sha256 },
    f12: { pages: cachedPdf.pages.length, cached: [value, cached], hash: cachedPdf.sha256 },
  }), contentType: 'application/json' })
})

test('I22-V04/I22-V06 verifies merged and wide tall tables and keeps page navigation read only', async ({ page, baseURL }, info) => {
  await open(page, baseURL, 'F02')
  const before = await snapshot(page)
  await preview(page)
  const cells = frame(page).locator('td,th')
  expect(await cells.count()).toBe(f02.anchors)
  await expect(frame(page).locator('th[rowspan="2"][colspan="2"]')).toHaveText('Region')
  await expect(frame(page).locator('th[colspan="3"]')).toHaveText('Series')
  await expect(frame(page).locator('td[rowspan="3"]')).toHaveText('Total')
  const { path: mergedPath, result: pdf } = await fromPreview(page, info, 'f02-merged')
  await info.attach('f02-rendered-page', { path: renderPrintedPage(mergedPath, 1, info.outputPath('f02-page')), contentType: 'image/png' })
  expect(pdf.pages).toHaveLength(1)
  for (const value of ['Region', 'Series', 'First', 'Second', 'Third', 'East', 'Total', 'West', 'North']) {
    expect(pdf.pages[0].words.map(word => word.value)).toContain(value)
  }
  await page.keyboard.press('Escape')
  expect(await snapshot(page)).toBe(before)
  await open(page, baseURL, 'F10')
  await preview(page)
  const table = frame(page).locator('table')
  await expect(table.locator('tr')).toHaveCount(50)
  expect(await table.evaluate(element => {
    const tableBox = element.getBoundingClientRect()
    return tableBox.right <= element.ownerDocument.documentElement.clientWidth
  })).toBe(true)
  const large = (await fromPreview(page, info, 'f10-wide-tall')).result
  expect(large.pages.length).toBeGreaterThan(1)
  expect(large.pages.every(p => p.words.every(w => w.left >= 32 && w.right <= p.width - 32))).toBe(true)
  expect(large.pages.flatMap(p => p.words).length).toBeGreaterThan(500)
  await info.attach('table-pdf-observation', { body: JSON.stringify({
    f02: { pages: pdf.pages.length, anchors: f02.anchors, hash: pdf.sha256 },
    f10: { pages: large.pages.length, words: large.pages.flatMap(p => p.words).length, hash: large.sha256 },
  }), contentType: 'application/json' })
})

test('I22-V06/I22-V07 guards boundaries and presentation with modal keyboard and CSP', async ({ page, baseURL }, info) => {
  await open(page, baseURL, 'F06')
  const requests: string[] = []
  page.on('request', request => requests.push(new URL(request.url()).origin))
  await editor(page).dispatchEvent('compositionstart')
  await expect(controls(page).getByRole('button')).toBeDisabled()
  await editor(page).dispatchEvent('compositionend')
  await preview(page)
  const iframe = modal(page).locator('iframe')
  await expect(iframe).toHaveAttribute('sandbox', 'allow-same-origin allow-modals')
  await editor(page).dispatchEvent('compositionstart')
  await expect(iframe).toHaveCount(0)
  await expect(modal(page)).toContainText('문서가 변경되었거나 사용할 수 없습니다')
  await editor(page).dispatchEvent('compositionend')
  await expect(iframe).toBeVisible()
  await expect(print(page)).toBeEnabled()
  const starts = modal(page).getByRole('combobox', { name: '페이지 경계 추가' })
  const headingOption = starts.getByRole('option', { name: /항목/ })
  await starts.selectOption({ label: (await headingOption.textContent())! })
  await expect(frame(page).locator('.output-page')).toHaveCount(2)
  await modal(page).getByRole('button', { name: '발표 보기' }).click()
  await expect(print(page)).toBeDisabled()
  await expect(frame(page).locator('h1')).toHaveText('개요')
  await page.keyboard.press('ArrowRight')
  await expect(frame(page).locator('h3')).toHaveText('항목')
  await modal(page).getByRole('button', { name: '이전' }).click()
  await expect(frame(page).locator('h1')).toHaveText('개요')
  await modal(page).getByRole('button', { name: '전체 출력' }).click()
  await modal(page).getByRole('button', { name: /항목.*경계 제거/ }).click()
  await expect(frame(page).locator('.output-page')).toHaveCount(1)
  await starts.selectOption({ label: (await headingOption.textContent())! })
  await modal(page).getByRole('button', { name: '경계 초기화' }).click()
  await expect(frame(page).locator('.output-page')).toHaveCount(1)
  for (const width of [390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 850 })
    const bounds = (await modal(page).boundingBox())!
    expect(bounds.x).toBeGreaterThanOrEqual(0)
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(width)
  }
  const shot = info.outputPath('preview.png')
  await modal(page).screenshot({ path: shot })
  await info.attach('presentation-preview', { path: shot, contentType: 'image/png' })
  await page.keyboard.press('Escape')
  await expect(controls(page).getByRole('button')).toBeFocused()
  expect(requests.every(origin => origin === new URL(page.url()).origin)).toBe(true)
  await open(page, baseURL, 'F11')
  await preview(page)
  for (const literal of f11.literals) await expect(frame(page).locator('body')).toContainText(literal)
  await expect(frame(page).locator('a[href], img, [contenteditable], script, form')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await editor(page).fill('한'.repeat(710000))
  await controls(page).getByRole('button').click()
  await expect(controls(page)).toContainText('문서 출력 미리보기를 열 수 없습니다')
  await expect(modal(page)).not.toBeVisible()
})

test('I22-V05 compares text vector foreignObject and raster SVG representations offline', async ({ page, baseURL }, info) => {
  await open(page, baseURL, 'F06')
  const sample = await page.evaluate(({ rows, cols, cells, title, cached }) => {
    const svgNS = 'http://www.w3.org/2000/svg'
    const svg = document.createElementNS(svgNS, 'svg')
    svg.setAttribute('width', '600')
    svg.setAttribute('height', '232')
    const addText = (parent: SVGElement, label: string, x: number, y: number) => {
      const element = document.createElementNS(svgNS, 'text')
      element.setAttribute('x', String(x))
      element.setAttribute('y', String(y))
      element.textContent = label
      parent.append(element)
    }
    addText(svg, title, 6, 23)
    for (const cell of cells) {
      const rectangle = document.createElementNS(svgNS, 'rect')
      rectangle.setAttribute('x', String(cell.col * 100))
      rectangle.setAttribute('y', String(37 + cell.row * 30))
      rectangle.setAttribute('width', String(cell.colSpan * 100))
      rectangle.setAttribute('height', String(cell.rowSpan * 30))
      rectangle.setAttribute('fill', '#fff')
      rectangle.setAttribute('stroke', '#222')
      svg.append(rectangle)
      if ('value' in cell.value) addText(svg, String(cell.value.value), cell.col * 100 + 8, 58 + cell.row * 30)
    }
    addText(svg, 'Cached ' + cached.join(' / '), 6, 37 + rows * 30 + 22)
    const vector = new XMLSerializer().serializeToString(svg)
    const foreign = '<svg xmlns="' + svgNS + '" width="300" height="60"><foreignObject width="300" height="60">' +
      '<p xmlns="http://www.w3.org/1999/xhtml">Embedded HTML</p></foreignObject></svg>'
    const canvas = document.createElement('canvas')
    canvas.width = cols * 100
    canvas.height = 30
    const context = canvas.getContext('2d')!
    context.fillStyle = '#184960'
    context.fillRect(0, 0, 500, 30)
    context.fillStyle = '#fff'
    context.fillText('Raster sample', 10, 20)
    const png = canvas.toDataURL()
    return { vector, foreign, raster: '<svg xmlns="' + svgNS + '" width="500" height="30">' +
      '<image width="500" height="30" href="' + png + '"/></svg>' }
  }, { ...f02Input, title: String(f06.headings[0][1]), cached: f12.copyR1 })
  for (const [kind, svg] of Object.entries(sample)) {
    const url = new URL('/__test__/svg-' + kind, page.url()).href
    await page.route(url, route => route.fulfill({ contentType: 'image/svg+xml; charset=utf-8', body: svg }))
    await page.goto(url)
    if (kind === 'vector') {
      await expect(page.locator('rect')).toHaveCount(f02.anchors)
      await expect(page.locator('rect[width="200"][height="60"]')).toHaveCount(1)
      await expect(page.locator('text').first()).toHaveText(String(f06.headings[0][1]))
      await expect(page.locator('text').last()).toHaveText('Cached 2 / 4')
      expect(await page.locator('text').first().evaluate(element => (element as SVGTextElement).getComputedTextLength())).toBeGreaterThan(0)
    } else if (kind === 'foreign') {
      await expect(page.locator('foreignObject p')).toBeVisible()
      await expect(page.locator('text')).toHaveCount(0)
    } else {
      await expect(page.locator('image[href^="data:image/png;base64,"]')).toBeVisible()
      await expect(page.locator('text')).toHaveCount(0)
    }
    await info.attach('svg-' + kind, { body: await page.screenshot(), contentType: 'image/png' })
  }
})
