import { expect, test } from '@playwright/test'
import type { Page, TestInfo } from '@playwright/test'
import { coordinateCells } from '../../packages/fixtures/src/coordinate.mjs'
import f10 from '../../packages/fixtures/data/v1/F10/expected.json' with { type: 'json' }
import { getDocANativeCase } from '@bm/fixtures'
import { f05Html, f05Tsv } from './support/native-fixtures.mjs'
import f01Input from '../../packages/fixtures/data/v1/F01/input.json' with { type: 'json' }
import f01 from '../../packages/fixtures/data/v1/F01/expected.json' with { type: 'json' }
import f02Input from '../../packages/fixtures/data/v1/F02/input.json' with { type: 'json' }
import f02 from '../../packages/fixtures/data/v1/F02/expected.json' with { type: 'json' }
import f03 from '../../packages/fixtures/data/v1/F03/expected.json' with { type: 'json' }
import f04 from '../../packages/fixtures/data/v1/F04/expected.json' with { type: 'json' }
import f05 from '../../packages/fixtures/data/v1/F05/expected.json' with { type: 'json' }
import f06 from '../../packages/fixtures/data/v1/F06/expected.json' with { type: 'json' }
import f11 from '../../packages/fixtures/data/v1/F11/input.json' with { type: 'json' }

type Mode = 'EXTENDED' | 'NATIVE'
const editor = (page: Page) => page.getByRole('textbox', { name: '문단 편집' })
const table = (page: Page) => editor(page).locator('table')
const status = (page: Page) => page.locator('[data-feedback-target="status-panel"]')
const tools = (page: Page) => page.getByRole('group', { name: 'Excel 표 교환' })
const address = (base: string | undefined, id: string, mode: Mode = 'EXTENDED') =>
  'http://127.0.0.1:' + (Number(new URL(base!).port) + 1) + '/?candidate=DOC-A&mode=' + mode + '&case=' + id + '-C01'
const load = (page: Page) => page.getByRole('button', { name: '평가 원본 열기' }).click()
const saved = async (page: Page) => expect(status(page)).toContainText('이 탭에 초안을 저장했습니다.')
const attach = (info: TestInfo, name: string, value: unknown) =>
  info.attach(name, { body: JSON.stringify(value), contentType: 'application/json' })

async function grant(page: Page, url: string) {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(url).origin })
}
async function writeClipboard(page: Page, html?: string, plain?: string) {
  await page.evaluate(async ({ html, plain }) => {
    const data: Record<string, Blob> = {}
    if (html !== undefined) data['text/html'] = new Blob([html], { type: 'text/html' })
    if (plain !== undefined) data['text/plain'] = new Blob([plain], { type: 'text/plain' })
    await navigator.clipboard.write([new ClipboardItem(data)])
  }, { html, plain })
}
async function excelPaste(page: Page, html?: string, plain?: string, replace = false) {
  await writeClipboard(page, html, plain)
  await tools(page).getByRole('button', { name: replace ? 'Excel 표로 선택 셀 바꾸기' : 'Excel 표 붙여넣기' }).click()
  await expect(tools(page)).toContainText('Ctrl+V')
  await page.keyboard.press('Control+v')
}
async function copy(page: Page, cell = 0) {
  await table(page).locator('td,th').nth(cell).click()
  await tools(page).getByRole('button', { name: '선택 표 복사', exact: true }).click()
  await expect(tools(page)).toContainText('선택 표를 복사했습니다.')
  return page.evaluate(async () => {
    const [item] = await navigator.clipboard.read()
    return { html: await (await item.getType('text/html')).text(), plain: await (await item.getType('text/plain')).text() }
  })
}
function key(id: string, mode: Mode) {
  const fixture = getDocANativeCase(id + '-C01')!
  return ['bm-draft', 'v1', 'DOC-A', mode, fixture.caseId, fixture.fixtureVersion, fixture.hash].join(':')
}
type DraftRecord = { revision: number; raw: string }
async function draft(page: Page, id: string, write?: DraftRecord) {
  return page.evaluate(({ suffix, write }) => new Promise<{ key: string; record?: DraftRecord }>((resolve, reject) => {
    const request = indexedDB.open('bm-doc-a-extended-v1', 1)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const id = sessionStorage.getItem('bm-draft:extended:tab:v1') + ':' + suffix
      const transaction = db.transaction('drafts', write ? 'readwrite' : 'readonly')
      const store = transaction.objectStore('drafts')
      const reading = write ? store.put(write, id) : store.get(id)
      transaction.oncomplete = () => { db.close(); resolve({ key: id, record: write ?? reading.result }) }
      transaction.onabort = () => { db.close(); reject(transaction.error) }
    }
  }), { suffix: key(id, 'EXTENDED'), write })
}
const values = (page: Page) => table(page).first().locator('tr').evaluateAll(rows =>
  rows.map(row => [...row.querySelectorAll('td,th')].map(cell => cell.textContent ?? '')))
const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
function fixtureHtml(input: typeof f01Input | typeof f02Input) {
  const rows = Array.from({ length: input.rows }, (_, row) =>
    input.cells.filter(cell => cell.row === row).map(({ value, rowSpan, colSpan }) => {
      const text = 'displayText' in value ? String(value.displayText) : 'value' in value ? String(value.value) : ''
      const kind = value.kind === 'text' ? ' x:str=""' : value.kind === 'number' ? ' x:num="' + value.value + '"' :
        value.kind === 'boolean' ? ' x:bool="' + (value.value ? '1' : '0') + '"' : ''
      return '<td' + kind + (rowSpan > 1 ? ' rowspan="' + rowSpan + '"' : '') +
        (colSpan > 1 ? ' colspan="' + colSpan + '"' : '') + '>' + escape(text) + '</td>'
    }).join(''))
  return '<table xmlns:x="urn:schemas-microsoft-com:office:excel"><tbody>' +
    rows.map(row => '<tr>' + row + '</tr>').join('') + '</tbody></table>'
}

test('I13-V03 preserves F01 display spaces and typed blanks through trusted paste, copy and restore', async ({ page, baseURL }, info) => {
  const url = address(baseURL, 'F01')
  await grant(page, url)
  await page.goto(url)
  await expect(editor(page)).toBeEditable()
  await excelPaste(page, fixtureHtml(f01Input))
  await expect(tools(page)).toContainText('Excel 표를 적용했습니다.')
  const expected = f01.values.map(row => row.map(value => String(value ?? '')))
  expect(await values(page)).toEqual(expected)
  await saved(page)
  const source = (await draft(page, 'F01')).record!
  const rows = JSON.parse(source.raw).content.content.find((node: { type: string }) => node.type === 'table').content
  expect(rows.map((row: { content: { attrs: { origin: { value: { kind: string } } } }[] }) =>
    row.content.map(cell => cell.attrs.origin.value.kind).join(' '))).toEqual(f01.types)
  const copied = await copy(page)
  expect(copied.plain).toContain(' ')
  const parsed = await page.evaluate(html => [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('tr')].map(row =>
    [...row.querySelectorAll('td')].map(cell => cell.textContent)), copied.html)
  expect(parsed).toEqual(expected)
  await page.reload()
  await expect(status(page)).toContainText('이 탭의 초안을 복원했습니다.')
  expect(await values(page)).toEqual(expected)
  expect((await draft(page, 'F01')).record).toEqual(source)
  await page.goto(address(baseURL, 'F01', 'NATIVE'))
  await expect(table(page)).toHaveCount(0)
  await expect(editor(page)).toBeEditable()
  await attach(info, 'i13-f01', { nativeHistoricalValues: 24, extendedValues: 25, positions: f01.positions, typedRows: f01.types.length })
})

test('I13-V07 preserves F05 TSV controls and rejects conflicting paired MIME', async ({ page, baseURL }, info) => {
  const url = address(baseURL, 'F05')
  await grant(page, url)
  await page.goto(url)
  await expect(editor(page)).toBeEditable()
  await excelPaste(page, undefined, f05Tsv)
  await expect(tools(page)).toContainText('Excel 표를 적용했습니다.')
  expect(await values(page)).toEqual(f05.values)
  await saved(page)
  const output = await copy(page)
  expect(output.plain).toContain('"a\r\nb"')
  expect(output.plain).toContain('"c\nd"')
  expect(output.plain).toContain('"tab\t""quote"" &"')
  const original = (await draft(page, 'F05')).record
  await page.goto(address(baseURL, 'F11'))
  await expect(editor(page)).toBeEditable()
  await excelPaste(page, f05Html, 'conflicting')
  await expect(tools(page).getByRole('alert')).toContainText('가져오지 못했습니다')
  await expect(table(page)).toHaveCount(0)
  expect((await draft(page, 'F11')).record).toBeUndefined()
  await page.goto(url)
  await expect(status(page)).toContainText('복원했습니다')
  expect((await draft(page, 'F05')).record).toEqual(original)
  await page.getByRole('button', { name: '초기화', exact: true }).click()
  await page.getByRole('button', { name: '초안 초기화' }).click()
  await expect(editor(page)).toBeEditable()
  await excelPaste(page, f05Html, f05Tsv)
  await expect(tools(page)).toContainText('Excel 표를 적용했습니다.')
  expect(await values(page)).toEqual(f05.values)
  await attach(info, 'i13-f05', { values: f05.values.flat().length, controlRoundtrip: ['CRLF', 'LF', 'Tab'], consistentDualMime: 'accepted', conflictingMime: 'rejected' })
})

test('I13-V01/I13-V02 isolates mode bundles, admission routes, drafts and the feedback preview', async ({ page, baseURL }, info) => {
  const requests: string[] = []
  const parse = /\/(?:extended\/|packages\/exchange\/|[^/]*(?:parse5|entities)[^/]*\.js|assets\/entry-[^/]+\.(?:js|css))/
  page.on('request', request => requests.push(new URL(request.url()).pathname))
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'NATIVE' })).toHaveAttribute('aria-pressed', 'true')
  expect(requests.filter(path => parse.test(path))).toEqual([])
  await page.getByRole('link', { name: '편집기 열기' }).click()
  await expect(editor(page)).toBeEditable()
  await editor(page).fill('NATIVE 합성 초안')
  await saved(page)
  expect(requests.filter(path => parse.test(path))).toEqual([])
  await page.getByRole('link', { name: 'EXTENDED 열기' }).click()
  await expect(editor(page)).toHaveText(f06.paragraph)
  expect(requests.some(path => parse.test(path))).toBe(true)
  await expect(page.getByRole('button', { name: '실행 취소' })).toBeDisabled()
  await editor(page).fill('EXTENDED 합성 초안')
  await saved(page)
  await page.getByRole('button', { name: '구성 요소 피드백' }).click()
  await page.getByRole('menuitem', { name: '이 구성 요소 피드백' }).click()
  const feedback = page.getByRole('dialog', { name: '피드백 작성' })
  await feedback.getByLabel('제목').fill('EXTENDED 평가')
  await feedback.getByLabel('내용', { exact: true }).fill('합성 대상 검증')
  await feedback.getByRole('button', { name: '공개 미리보기' }).click()
  await expect(feedback.getByText('전체 공개 데이터')).toBeVisible()
  const data = feedback.locator('details').filter({ hasText: '전체 공개 데이터' })
  await data.locator('summary').click()
  const preview = JSON.parse((await data.locator('pre').textContent())!)
  expect(preview.target).toMatchObject({ mode: 'EXTENDED', candidateId: 'DOC-A', engineVersion: '3.35.1',
    fixture: { caseId: 'F06-C01' }, componentKey: 'editor-surface' })
  expect(preview.target).not.toHaveProperty('route')
  await page.keyboard.press('Escape')
  await page.getByRole('link', { name: 'Hub로 돌아가기' }).click()
  await expect(page.getByRole('button', { name: 'EXTENDED' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'NATIVE' }).click()
  await page.getByRole('link', { name: '편집기 열기' }).click()
  await expect(editor(page)).toHaveText('NATIVE 합성 초안')
  await page.getByRole('link', { name: 'EXTENDED 열기' }).click()
  await expect(editor(page)).toHaveText('EXTENDED 합성 초안')
  await attach(info, 'i13-v01-v02', { hubConverter: 0, nativeConverter: 0, extendedConverter: true,
    isolatedDrafts: 2, feedbackMode: preview.target.mode })
})

async function selectCells(page: Page, first: number, last: number) {
  const cells = table(page).locator('td,th')
  await cells.nth(first).click()
  await cells.nth(last).click({ modifiers: ['Shift'] })
  await expect(table(page).locator('.selectedCell').first()).toBeVisible()
}

const geometry = (page: Page) => table(page).first().evaluate(node => {
  const grid: string[][] = []
  const anchors: Record<string, string> = {}
  for (const row of (node as HTMLTableElement).rows) {
    const r = row.rowIndex
    grid[r] ??= []
    let col = 0
    for (const cell of row.cells) {
      while (grid[r][col]) col++
      const id = String.fromCharCode(65 + col) + (r + 1)
      anchors[id] = cell.textContent ?? ''
      for (let y = r; y < r + cell.rowSpan; y++) {
        grid[y] ??= []
        for (let x = col; x < col + cell.colSpan; x++) grid[y][x] = id
      }
    }
  }
  return { anchors, coverage: grid.map(row => row.join(' ')) }
})

test('I13-V04/I13-V09 preserves F02 topology, rejects a partial merge and keeps cut and undo atomic', async ({ page, baseURL }, info) => {
  const url = address(baseURL, 'F02')
  await grant(page, url)
  await page.goto(url)
  await expect(editor(page)).toBeEditable()
  await excelPaste(page, fixtureHtml(f02Input))
  await expect(tools(page)).toContainText('적용했습니다')
  expect((await geometry(page)).coverage).toEqual(f02.topology)
  await saved(page)
  page.once('dialog', dialog => void dialog.accept())
  await load(page)
  await saved(page)
  const original = await geometry(page)
  expect(original.coverage).toEqual(f02.topology)
  expect(Object.keys(original.anchors)).toHaveLength(f02.anchors)
  for (const [cell, value] of Object.entries(f02.anchorValues)) expect(original.anchors[cell]).toBe(String(value))
  const before = (await draft(page, 'F02')).record
  const clipboard = await copy(page)
  const copiedSpans = await page.evaluate(html => [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('[rowspan],[colspan]')]
    .map(node => [(node as HTMLTableCellElement).rowSpan, (node as HTMLTableCellElement).colSpan]), clipboard.html)
  expect(copiedSpans).toEqual([[2, 2], [1, 3], [3, 1]])
  // C2:E3 crosses the D3:D5 anchor. Neither copy nor cut may touch source or clipboard.
  await selectCells(page, 2, 9)
  await page.evaluate(() => navigator.clipboard.writeText('sentinel'))
  await tools(page).getByRole('button', { name: '선택 표 잘라내기' }).click()
  await expect(tools(page).getByRole('alert')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('sentinel')
  expect((await draft(page, 'F02')).record).toEqual(before)
  expect(await geometry(page)).toEqual(original)
  // A3:B3 is independent of all three merges.
  await selectCells(page, 5, 6)
  await tools(page).getByRole('button', { name: '선택 표 잘라내기' }).click()
  await expect(tools(page)).toContainText('선택 표를 잘라냈습니다.')
  await expect(table(page).locator('td,th').nth(5)).toHaveText('')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('East\t1')
  await page.getByRole('button', { name: '실행 취소', exact: true }).click()
  expect(await geometry(page)).toEqual(original)
  await page.getByRole('button', { name: '다시 실행', exact: true }).click()
  await expect(table(page).locator('td,th').nth(5)).toHaveText('')
  await page.getByRole('button', { name: '실행 취소', exact: true }).click()
  await saved(page)
  await page.reload()
  expect(await geometry(page)).toEqual(original)
  await table(page).locator('td,th').first().locator('p').click()
  const command = page.getByRole('combobox', { name: '표', exact: true })
  await command.selectOption({ label: '셀 분할' })
  await expect(table(page).locator('td,th')).toHaveCount(f02.anchors + 3)
  await page.getByRole('button', { name: '실행 취소', exact: true }).click()
  expect(await geometry(page)).toEqual(original)
  await table(page).locator('td,th').last().locator('p').click()
  await command.selectOption({ label: '아래에 행 추가' })
  await expect(table(page).locator('tr')).toHaveCount(6)
  await page.getByRole('button', { name: '실행 취소', exact: true }).click()
  expect(await geometry(page)).toEqual(original)
  await attach(info, 'i13-f02', { anchorCount: f02.anchors, coveredPositions: f02.positions, rejectedPartialMerge: true,
    copiedMerges: copiedSpans.length, cutUndoRedoRestore: true, splitAndRowUndo: true })
})

test('I13-V05 renders and exports F03 cell formatting and records actual dimensions', async ({ page, baseURL }, info) => {
  await grant(page, address(baseURL, 'F03'))
  await page.goto(address(baseURL, 'F03'))
  await load(page)
  await saved(page)
  const cell = table(page).locator('td').first()
  const observed = await cell.evaluate(node => {
    const computed = getComputedStyle(node)
    const text = getComputedStyle(document.createTreeWalker(node, NodeFilter.SHOW_TEXT).nextNode()!.parentElement!)
    const row = (node.closest('table') as HTMLTableElement).rows
    return {
      fill: computed.backgroundColor, vertical: computed.verticalAlign, wrap: computed.whiteSpace,
      top: computed.borderTopStyle, right: computed.borderRightStyle,
      bottom: computed.borderBottomStyle, left: computed.borderLeftStyle,
      align: getComputedStyle(node.querySelector('p')!).textAlign, color: text.color,
      font: text.fontFamily, fontPx: Number.parseFloat(text.fontSize), weight: text.fontWeight,
      italic: text.fontStyle, underline: Boolean(node.querySelector('u')), strike: Boolean(node.querySelector('s')),
      heights: [...row].map(item => item.getBoundingClientRect().height),
      heightStyles: [...row].map(item => item.style.height),
      widths: [...row[0].cells].map(item => item.getBoundingClientRect().width),
    }
  })
  const expected = f03.styleAttributes
  expect(observed).toMatchObject({ fill: 'rgb(237, 243, 247)', vertical: expected['vertical-align'], wrap: 'pre-wrap',
    top: expected['border-top'], right: expected['border-right'], bottom: expected['border-bottom'],
    left: expected['border-left'], align: expected.align, color: 'rgb(23, 41, 56)', font: expected['font-family'],
    weight: '700', italic: 'italic', underline: expected.underline, strike: expected.strike,
    heightStyles: expected['row-height'].map(height => height + 'px') })
  expect(Math.abs(observed.fontPx * 0.75 - expected['font-size'])).toBeLessThanOrEqual(0.5)
  const output = await copy(page)
  const styles = await page.evaluate(html => {
    const table = new DOMParser().parseFromString(html, 'text/html')
    return [...table.querySelectorAll('td, tr, col')].map(node => node.getAttribute('style') ?? '')
  }, output.html)
  expect(styles.join(' ')).toContain('mso-number-format:"0.0%"')
  expect(styles.join(' ')).toContain('border-right:1px dashed #223344')
  await page.getByLabel('셀 채우기').selectOption('#F6EACF')
  await expect(cell).toHaveCSS('background-color', 'rgb(246, 234, 207)')
  await page.getByRole('button', { name: '실행 취소', exact: true }).click()
  await expect(cell).toHaveCSS('background-color', observed.fill)
  await page.getByLabel('행 높이').selectOption('40')
  await expect(table(page).locator('tr').first()).toHaveCSS('height', '40px')
  await page.getByRole('button', { name: '실행 취소', exact: true }).click()
  await expect(table(page).locator('tr').first()).toHaveCSS('height', '28px')
  const inTolerance = (actual: number, target: number) => Math.abs(actual - target) <= Math.max(2, target * 0.05)
  await page.screenshot({ path: info.outputPath('extended-f03.png') })
  await saved(page)
  await page.getByRole('button', { name: '초기화', exact: true }).click()
  await page.getByRole('button', { name: '초안 초기화' }).click()
  await expect(editor(page)).toBeEditable()
  await excelPaste(page, `<table><colgroup><col style="width:112px"><col style="width:84px"></colgroup>
    <tr style="height:28px"><td x:str="" style="font-family:Arial;font-size:11pt;font-weight:bold;font-style:italic;
    text-decoration:underline;color:#172938;background-color:#EDF3F7;border-top:1px solid #223344;
    border-right:1px dashed #223344;border-bottom:1px double #223344;border-left:1px dotted #223344;
    text-align:center;vertical-align:middle;white-space:pre-wrap;mso-number-format:'@'">Styled</td>
    <td x:num="0.125" style="mso-number-format:'0.0%'">12.5%</td></tr>
    <tr style="height:20px"><td></td><td x:str="">Plain</td></tr></table>`)
  await expect(tools(page)).toContainText('Excel 표를 적용했습니다.')
  await expect(cell).toHaveCSS('background-color', observed.fill)
  await expect(cell).toHaveCSS('border-right-style', expected['border-right'])
  await attach(info, 'i13-f03', { ...observed, numberFormatsExported: 2,
    rowHeightTolerance: observed.heights.map((height, i) => inTolerance(height, expected['row-height'][i])),
    colWidthTolerance: observed.widths.map((width, i) => inTolerance(width, expected['col-width'][i])) })
})

test('I13-V06/I13-V09 preserves F04 displays, static formula cache and edited value coherence', async ({ page, baseURL }, info) => {
  const url = address(baseURL, 'F04')
  await grant(page, url)
  await page.goto(url)
  await load(page)
  const expected = f04.values.map(row => row.map(value => String(value ?? '')))
  expected[0][4] = f04.display.E1
  expect(await values(page)).toEqual(expected)
  await saved(page)
  const snapshot = (await draft(page, 'F04')).record!
  const output = await copy(page)
  expect(output.plain).toContain('000123')
  expect(output.plain).toContain('12345678901234567890')
  for (const value of f11.literals.map(literal => literal.replace('kept', 'text'))) expect(output.plain).toContain("'" + value)
  const markers = JSON.parse(snapshot.raw).content.content[0].content
  expect(markers[1].content.slice(0, 3).map((cell: { attrs: { origin: { value: { dateSystem: string; serial: number } } } }) =>
    [cell.attrs.origin.value.dateSystem, cell.attrs.origin.value.serial])).toEqual(Object.values(f04.serials))
  await table(page).locator('td').first().click()
  await page.keyboard.press('End')
  await page.keyboard.insertText('x')
  await expect(table(page).locator('td').first()).toHaveText('000123x')
  await saved(page)
  expect(JSON.parse((await draft(page, 'F04')).record!.raw).content.content[0].content[0].content[0].attrs.origin).toBeNull()
  await page.getByRole('button', { name: '실행 취소', exact: true }).click()
  await saved(page)
  expect(JSON.parse((await draft(page, 'F04')).record!.raw).content.content[0].content[0].content[0].attrs.origin.value.value).toBe('000123')
  await page.goto(address(baseURL, 'F01'))
  await expect(editor(page)).toBeEditable()
  await excelPaste(page, '<table xmlns:x="urn:schemas-microsoft-com:office:excel"><tr><td x:num="3" x:fmla="=SUM(A1:A2)">3</td></tr></table>')
  await expect(tools(page)).toContainText('Excel 표를 적용했습니다.')
  await expect(table(page).locator('td')).toHaveText('3')
  await expect(tools(page)).toContainText('손실 및 주의')
  await saved(page)
  expect((await draft(page, 'F01')).record!.raw).not.toContain('SUM(A1:A2)')
  expect((await draft(page, 'F01')).record!.raw).toContain('"kind":"number"')
  await attach(info, 'i13-f04', { cells: expected.flat().length, serials: Object.values(f04.serials), protectedLiteralCount: 4,
    storedFormulaExpressions: 0, cachedFormulaCells: 1, editedMetadataCleared: true })
})

test('I13-V08 rejects untrusted paste and mismatched replacement and preserves ordinary paragraph paste', async ({ page, baseURL }, info) => {
  const url = address(baseURL, 'F01')
  await grant(page, url)
  await page.goto(url)
  await expect(editor(page)).toBeEditable()
  await writeClipboard(page, undefined, 'safe paragraph')
  await editor(page).focus()
  await page.keyboard.press('Control+v')
  await expect(editor(page)).toHaveText('safe paragraph')
  await saved(page)
  const original = (await draft(page, 'F01')).record
  await tools(page).getByRole('button', { name: 'Excel 표 붙여넣기' }).click()
  await editor(page).evaluate(node => {
    const data = new DataTransfer()
    data.setData('text/plain', 'A\tB')
    node.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
  })
  await expect(tools(page).getByRole('alert')).toContainText('ORDER')
  expect((await draft(page, 'F01')).record).toEqual(original)
  await tools(page).getByRole('button', { name: 'Excel 표 붙여넣기' }).click()
  await expect(tools(page)).toContainText('Ctrl+V')
  await page.keyboard.press('Escape')
  await expect(tools(page)).toContainText('취소했습니다')
  await excelPaste(page, undefined, 'A\tB\r\nC\tD\r\n')
  await expect(tools(page)).toContainText('적용했습니다')
  await saved(page)
  const before = (await draft(page, 'F01')).record
  await selectCells(page, 0, 1)
  await excelPaste(page, undefined, 'too short', true)
  await expect(tools(page).getByRole('alert')).toContainText('TOPOLOGY')
  expect((await draft(page, 'F01')).record).toEqual(before)
  page.once('dialog', dialog => void dialog.dismiss())
  await excelPaste(page, undefined, 'X\tY', true)
  await expect(tools(page)).toContainText('취소했습니다')
  expect((await draft(page, 'F01')).record).toEqual(before)
  page.once('dialog', dialog => void dialog.accept())
  await excelPaste(page, undefined, 'X\tY', true)
  await expect(tools(page)).toContainText('적용했습니다')
  expect(await values(page)).toEqual([['X', 'Y'], ['C', 'D']])
  await page.getByRole('button', { name: '실행 취소', exact: true }).click()
  expect(await values(page)).toEqual([['A', 'B'], ['C', 'D']])
  await page.getByRole('button', { name: '읽기 모드' }).click()
  await expect(tools(page).getByRole('button', { name: 'Excel 표 붙여넣기' })).toBeDisabled()
  await attach(info, 'i13-v08', { untrusted: 'rejected', mismatched: 'rejected', cancelled: 'unchanged', replaced: 2, outsideChanged: 0 })
})

test('I13-V10 moves F06 semantic headings and keeps outline, general marks and undo', async ({ page, baseURL }, info) => {
  await page.goto(address(baseURL, 'F06'))
  await load(page)
  const headings = editor(page).locator('h1,h2,h3,h4,h5,h6')
  expect(await headings.evaluateAll(nodes => nodes.map(node => node.id))).toEqual(Object.keys(f06.parents))
  expect(await headings.evaluateAll(nodes => nodes.map(node => [Number(node.tagName.slice(1)), node.textContent]))).toEqual(f06.headings)
  for (const name of ['strong', 'em', 'u', 's']) await expect(editor(page).locator(name)).toHaveCount(1)
  await expect(editor(page).getByRole('img', { name: '합성 이미지' })).toBeVisible()
  const before = await headings.evaluateAll(nodes => nodes.map(node => node.id))
  await headings.last().click()
  await page.getByLabel('제목 정리').selectOption('up')
  const moved = [...before]
  ;[moved[moved.length - 2], moved[moved.length - 1]] = [moved[moved.length - 1], moved[moved.length - 2]]
  expect(await headings.evaluateAll(nodes => nodes.map(node => node.id))).toEqual(moved)
  const outline = page.getByRole('navigation', { name: '문서 개요' })
  await expect(outline.locator('li')).toHaveCount(before.length)
  await page.getByRole('button', { name: '실행 취소', exact: true }).click()
  expect(await headings.evaluateAll(nodes => nodes.map(node => node.id))).toEqual(before)
  await headings.last().click()
  await page.keyboard.press('Home')
  await page.keyboard.press('Shift+End')
  await page.keyboard.press('Backspace')
  await expect(headings.last()).toHaveText('')
  await page.getByLabel('제목 정리').selectOption('remove-empty')
  await expect(headings).toHaveCount(before.length - 1)
  await page.getByRole('button', { name: '실행 취소', exact: true }).click()
  await expect(headings).toHaveCount(before.length)
  await attach(info, 'i13-f06', { headings: before.length, semanticOutline: true, explicitMove: true,
    emptyHeadingCleanup: true, image: 'local synthetic PNG', attachment: 'unsupported' })
})

test('I13-V11 fences duplicated tabs, stale writers, corrupt snapshots and reset', async ({ page, baseURL }, info) => {
  const url = address(baseURL, 'F06')
  await page.goto(url)
  await expect(editor(page)).toBeEditable()
  await editor(page).fill('합성 last-good 초안')
  await saved(page)
  const initial = await draft(page, 'F06')
  // A same-origin window opened with its opener clones sessionStorage.
  const duplicate = page.waitForEvent('popup')
  await page.evaluate(url => { window.open(url) }, url)
  const clone = await duplicate
  await expect(editor(clone)).toHaveText(f06.paragraph)
  expect((await draft(clone, 'F06')).key).not.toBe(initial.key)
  await editor(clone).fill('다른 탭')
  await saved(clone)
  expect((await draft(page, 'F06')).record).toEqual(initial.record)
  await clone.close()
  await page.bringToFront()
  for (const fault of ['abort', 'quota']) {
    await page.evaluate(fault => {
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (...args) {
        if (this.name === 'drafts' && fault === 'quota') throw new DOMException('Synthetic quota', 'QuotaExceededError')
        const request = put.apply(this, args)
        if (this.name === 'drafts' && fault === 'abort') this.transaction.abort()
        return request
      }
    }, fault)
    await editor(page).fill('저장 실패 합성 검증 ' + fault)
    await expect(status(page).getByRole('alert')).toContainText('초안을 저장할 수 없습니다.')
    expect((await draft(page, 'F06')).record).toEqual(initial.record)
    page.once('dialog', dialog => void dialog.accept())
    await page.reload()
    await expect(editor(page)).toHaveText('합성 last-good 초안')
  }
  const newer = JSON.parse(initial.record!.raw)
  const revision = initial.record!.revision + 5
  newer.revision = 'r' + revision
  const external = { revision, raw: JSON.stringify(newer) }
  await draft(page, 'F06', external)
  await editor(page).fill('stale revision')
  await expect(status(page).getByRole('alert')).toContainText('초안을 저장할 수 없습니다.')
  expect((await draft(page, 'F06')).record).toEqual(external)
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expect(editor(page)).toHaveText('합성 last-good 초안')
  expect((await draft(page, 'F06')).record).toEqual(external)
  const wrongMode = { revision, raw: JSON.stringify({ ...newer, mode: 'NATIVE' }) }
  await draft(page, 'F06', wrongMode)
  await page.reload()
  await expect(editor(page)).toHaveAttribute('aria-readonly', 'true')
  expect((await draft(page, 'F06')).record).toEqual(wrongMode)
  await page.getByRole('button', { name: '초기화', exact: true }).click()
  await page.getByRole('button', { name: '초안 초기화' }).click()
  await expect(editor(page)).toBeEditable()
  await expect(editor(page)).toHaveText(f06.paragraph)
  expect((await draft(page, 'F06')).record).toBeUndefined()
  await attach(info, 'i13-v11', { cloneSeparated: true, staleAndCorruptPreserved: true, scopedReset: true, bfCacheLifecycle: 'simulated', transactionAbort: 'observed', quota: 'simulated' })
})

test('I13-V12 exercises five EXTENDED viewports, keyboard and Chromium composition', async ({ page, baseURL, context }, info) => {
  await page.setViewportSize({ width: 390, height: 850 })
  await grant(page, address(baseURL, 'F06'))
  await page.goto(address(baseURL, 'F06'))
  await load(page)
  for (const width of [390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 850 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: info.outputPath('extended-' + width + '.png') })
  }
  const anchor = page.getByRole('button', { name: 'Excel 표 붙여넣기' })
  await anchor.focus()
  await page.keyboard.press('Enter')
  await expect(tools(page)).toContainText('Ctrl+V')
  await page.keyboard.press('Escape')
  await expect(tools(page)).toContainText('취소했습니다')
  await expect(anchor).toBeFocused()
  await editor(page).locator('p').first().click()
  await page.keyboard.press('End')
  const cdp = await context.newCDPSession(page)
  await cdp.send('Input.imeSetComposition', { text: 'ㅎ', selectionStart: 1, selectionEnd: 1 })
  await expect(status(page)).toContainText('입력 조합 중입니다.')
  await cdp.send('Input.imeSetComposition', { text: '한', selectionStart: 1, selectionEnd: 1 })
  await cdp.send('Input.insertText', { text: '한' })
  await cdp.detach()
  await expect(editor(page)).toContainText(f06.paragraph + '한')
  await expect.poll(async () => (await draft(page, 'F06')).record?.raw).toContain(f06.paragraph + '한')
  await saved(page)
  await page.reload()
  await expect(editor(page)).toContainText(f06.paragraph + '한')
  await attach(info, 'i13-v12', { viewportWidths: [390, 768, 1024, 1440, 1920], chromiumComposition: 'simulated', windowsIme: 'NOT TESTED' })
})

test('I13-V13 rejects F11 markup, formula metadata and unsafe fallback with zero egress', async ({ page, baseURL }, info) => {
  const url = address(baseURL, 'F11')
  await grant(page, url)
  const offsite: string[] = []
  page.on('request', request => { if (new URL(request.url()).origin !== new URL(url).origin) offsite.push(request.url()) })
  await page.goto(url)
  await load(page)
  await saved(page)
  const original = (await draft(page, 'F11')).record
  for (const html of f11.markup) {
    await editor(page).focus()
    await editor(page).evaluate((node, html) => {
      const data = new DataTransfer()
      data.setData('text/html', html)
      node.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
    }, html)
    await expect(status(page).getByRole('alert')).toContainText('안전한 텍스트 또는 표')
  }
  for (const expression of f11.formulas) {
    const attr = escape(expression).replaceAll('"', '&quot;')
    await excelPaste(page, '<table xmlns:x="urn:schemas-microsoft-com:office:excel"><tr><td x:num="1" x:fmla="' + attr + '">1</td></tr></table>')
    await expect(tools(page).getByRole('alert')).toContainText('가져오지 못했습니다')
  }
  await writeClipboard(page, undefined, 'sentinel')
  await editor(page).press('Control+a')
  await page.keyboard.press('Control+c')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('sentinel')
  expect((await draft(page, 'F11')).record).toEqual(original)
  expect(offsite).toEqual([])
  await attach(info, 'i13-f11', { activeMarkupRejected: f11.markup.length,
    unsafeFormulasRejected: f11.formulas.length, defaultCopyRejected: true, outbound: offsite.length })
})

test('I13-V14 measures paired F10 load, paste, edit, undo, commit and restore', async ({ browser, baseURL }, info) => {
  test.setTimeout(240000)
  const observations = []
  for (const mode of ['NATIVE', 'EXTENDED'] as const) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const url = address(baseURL, 'F10', mode)
    await grant(page, url)
    const cdp = await page.context().newCDPSession(page)
    await page.goto(url)
    for (const [rows, cols, size, count] of [[50, 20, 0, 30], [500, 20, 1, 5]]) {
      const input = [...coordinateCells(rows, cols)]
      const displays = input.map(cell => cell.value.kind === 'number' ? String(cell.value.value) : '')
      const marked = input.findIndex((cell, index) => cell.style?.weight === 'bold' && displays[index])
      const boldCount = input.filter((cell, index) => cell.style?.weight === 'bold' && displays[index]).length
      const generated = Array.from({ length: rows }, (_, row) => '<tr>' + Array.from({ length: cols }, (_, col) => {
        const i = row * cols + col
        const { style } = input[i]
        const value = displays[i]
        const display = style?.weight === 'bold' && value
          ? '<span style="color:' + style.color + '"><strong>' + value + '</strong></span>' : value
        return '<td>' + display + '</td>'
      }).join('') + '</tr>').join('')
      const html = '<table><tbody>' + generated + '</tbody></table>'
      const samples = []
      const startHeap = (await cdp.send('Runtime.getHeapUsage')).usedSize
      for (let n = 0; n < 3 + count; n++) {
        if (size) await page.getByLabel('표 크기').selectOption(String(size))
        const cells = table(page).locator('td')
        const last = String(f10.finalValues[size])
        const startLoad = performance.now()
        await load(page)
        await expect(cells.last()).toHaveText(last)
        const loadMs = performance.now() - startLoad
        const outcome = async () => {
          await expect(status(page)).toContainText(/이 탭에 초안을 저장했습니다|초안을 저장할 수 없습니다/)
          return !(await status(page).getByRole('alert').count())
        }
        const committed = await outcome()
        const saveMs = committed ? performance.now() - startLoad : null
        expect(await cells.count()).toBe(f10.positions[size])
        await expect(cells.nth(marked).locator('strong')).toHaveText(displays[marked])
        await cells.nth(1).click()
        await page.keyboard.press('End')
        const startEdit = performance.now()
        await page.keyboard.insertText('x')
        await expect(cells.nth(1)).toHaveText('1x')
        const editMs = performance.now() - startEdit
        const startUndo = performance.now()
        await page.keyboard.press('Control+z')
        await expect(cells.nth(1)).toHaveText('1')
        const undoMs = performance.now() - startUndo
        const lastGood = await outcome()
        if (!lastGood) page.once('dialog', dialog => void dialog.accept())
        const startRestore = performance.now()
        await page.reload()
        if (lastGood) await expect(cells.last()).toHaveText(last)
        else await expect(table(page)).toHaveCount(0)
        const restoreMs = lastGood ? performance.now() - startRestore : null
        if (lastGood) {
          const actual = await cells.evaluateAll(nodes => nodes.map(node => node.textContent))
          expect(actual).toEqual(displays)
          expect(await cells.locator('strong').count()).toBe(boldCount)
          await expect(cells.nth(marked).locator('strong')).toHaveText(displays[marked])
        }
        const bytes = committed ? mode === 'NATIVE'
          ? await page.evaluate(key => new TextEncoder().encode(sessionStorage.getItem(key)!).length, key('F10', mode))
          : new TextEncoder().encode((await draft(page, 'F10')).record!.raw).length : null
        const clear = async () => {
          await page.getByRole('button', { name: '초기화', exact: true }).click()
          await page.getByRole('button', { name: '초안 초기화' }).click()
          await expect(table(page)).toHaveCount(0)
          await expect(editor(page)).toBeEditable()
        }
        if (lastGood) await clear()
        await writeClipboard(page, html)
        if (mode === 'EXTENDED') {
          await tools(page).getByRole('button', { name: 'Excel 표 붙여넣기' }).click()
          await expect(tools(page)).toContainText('Ctrl+V')
        } else await editor(page).focus()
        const pasteStart = performance.now()
        await page.keyboard.press('Control+v')
        await expect(cells.last()).toHaveText(last)
        const pasteMs = performance.now() - pasteStart
        expect(await cells.count()).toBe(f10.positions[size])
        const pasteSaved = await outcome()
        const heapBytes = (await cdp.send('Runtime.getHeapUsage')).usedSize
        if (n >= 3) samples.push({ loadMs, pasteMs, editMs, undoMs, saveMs, restoreMs, bytes, heapBytes, pasteSaved })
        await clear()
      }
      expect(samples.length).toBe(count)
      const commits = samples.filter(sample => sample.saveMs !== null).length
      const restores = samples.filter(sample => sample.restoreMs !== null).length
      expect(commits).toBe(mode === 'NATIVE' && size === 1 ? 0 : count)
      expect(restores).toBe(commits)
      observations.push({ mode, rows, cols, warmups: 3, startHeap, commits, restores, samples })
    }
    await cdp.detach()
    await page.context().close()
  }
  await attach(info, 'i13-f10-paired', observations)
})
