import type { CellValue } from '@bm/contracts'
import { f05Html, f05Tsv } from './support/native-fixtures.mjs'
import { expect, test } from '@playwright/test'
import type { Page, TestInfo } from '@playwright/test'
import { docANativeScenarios, getDocANativeCase } from '@bm/fixtures'
import { coordinateCells } from '../../packages/fixtures/src/coordinate.mjs'
import f01Input from '../../packages/fixtures/data/v1/F01/input.json' with { type: 'json' }
import f01 from '../../packages/fixtures/data/v1/F01/expected.json' with { type: 'json' }
import f02 from '../../packages/fixtures/data/v1/F02/expected.json' with { type: 'json' }
import f03Input from '../../packages/fixtures/data/v1/F03/input.json' with { type: 'json' }
import f03 from '../../packages/fixtures/data/v1/F03/expected.json' with { type: 'json' }
import f04Input from '../../packages/fixtures/data/v1/F04/input.json' with { type: 'json' }
import f04 from '../../packages/fixtures/data/v1/F04/expected.json' with { type: 'json' }
import f05 from '../../packages/fixtures/data/v1/F05/expected.json' with { type: 'json' }
import f06 from '../../packages/fixtures/data/v1/F06/expected.json' with { type: 'json' }
import f10 from '../../packages/fixtures/data/v1/F10/expected.json' with { type: 'json' }
import f11 from '../../packages/fixtures/data/v1/F11/input.json' with { type: 'json' }

const editor = (page: Page) => page.getByRole('textbox', { name: '문단 편집' })
const table = (page: Page) => editor(page).locator('table')
const url = (base: string | undefined, id: string) =>
  'http://127.0.0.1:' + (Number(new URL(base!).port) + 1) + '/?candidate=DOC-A&mode=NATIVE&case=' + id + '-C01'
const key = (id: string) => {
  const fixture = getDocANativeCase(id + '-C01')!
  return ['bm-draft', 'v1', 'DOC-A', 'NATIVE', fixture.caseId, fixture.fixtureVersion, fixture.hash].join(':')
}
const draft = (page: Page, id: string) => page.evaluate(key => sessionStorage.getItem(key), key(id))
const load = (page: Page) => page.getByRole('button', { name: '평가 원본 열기' }).click()
const capture = (info: TestInfo, label: string, value: unknown) => info.attach(label, {
  body: JSON.stringify(value), contentType: 'application/json',
})
async function paste(page: Page, html = '', plain = '') {
  await editor(page).focus()
  return editor(page).evaluate((node, { html, plain }) => {
    const data = new DataTransfer()
    if (html) data.setData('text/html', html)
    if (plain) data.setData('text/plain', plain)
    return node.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
  }, { html, plain })
}
const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const tabular = (rows: readonly (readonly (string | number | boolean | null)[])[]) => '<table><tbody>' +
  rows.map(row => '<tr>' + row.map(value => '<td>' + escape(String(value ?? '')) + '</td>').join('') + '</tr>').join('') + '</tbody></table>'
async function values(page: Page) {
  return table(page).first().locator('tr').evaluateAll(rows => rows.map(row =>
    [...row.querySelectorAll('td,th')].map(cell => cell.textContent ?? '')))
}

test('I8-V02 opens all admitted scenarios and scopes drafts and feedback to the active case', async ({ page, baseURL }) => {
  for (const item of docANativeScenarios) {
    const id = item.fixtureId
    await page.goto(url(baseURL, id))
    await expect(editor(page)).toBeEditable()
    await expect(page.getByLabel('시나리오')).toHaveValue(item.caseId)
    expect(await draft(page, id)).toBeNull()
    if (id === 'F06') await expect(editor(page)).toHaveText(f06.paragraph)
    if (id === 'F05') {
      await editor(page).pressSequentially('scope test')
      await expect(page.getByText('이 탭에 초안을 저장했습니다.')).toBeVisible()
      await page.getByRole('button', { name: '구성 요소 피드백' }).click()
      await page.getByRole('menuitem', { name: '이 구성 요소 피드백' }).click()
      const feedback = page.getByRole('dialog', { name: '피드백 작성' })
      await expect(feedback).toBeVisible()
      await feedback.getByLabel('제목').fill('합성 시나리오 피드백')
      await feedback.getByLabel('내용', { exact: true }).fill('시나리오 대상 확인')
      await feedback.getByRole('button', { name: '공개 미리보기' }).click()
      await feedback.getByText('전체 공개 데이터').click()
      const details = JSON.parse(await feedback.locator('details').filter({ hasText: '전체 공개 데이터' }).locator('pre').textContent() ?? '')
      expect(details.target).toMatchObject({ candidateId: 'DOC-A', mode: 'NATIVE',
        fixture: { caseId: item.caseId, hash: item.hash }, componentKey: 'editor-surface' })
      await page.keyboard.press('Escape')
    }
  }
  await page.goto(url(baseURL, 'F05'))
  await expect(editor(page)).toHaveText('scope test')
  for (const suffix of ['&case=F05-C01', '&other=1']) {
    await page.goto(url(baseURL, 'F05') + suffix)
    await expect(editor(page)).toHaveCount(0)
    await expect(page.getByRole('alert')).toBeVisible()
  }
})

test('I8-V03 uses native synthetic HTML paste, browser copy and re-paste for the F01 matrix', async ({ page, context, baseURL }, info) => {
  const address = url(baseURL, 'F01')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(address).origin })
  await page.goto(address)
  const input = f01Input.cells.map(({ value }) => 'value' in value ? value.value ?? '' : '')
  await paste(page, tabular(Array.from({ length: f01Input.rows }, (_, row) =>
    input.slice(row * f01Input.cols, row * f01Input.cols + f01Input.cols))))
  const expected = f01.values.map(row => row.map(value => String(value ?? '')))
  const actual = await values(page)
  const mismatches = actual.flatMap((row, r) => row.flatMap((value, c) => value === expected[r][c] ? [] : [[r, c]]))
  expect(mismatches).toEqual([[1, 3]])
  expect(actual[1][3]).toBe('')
  const sourceSnapshot = await draft(page, 'F01')
  await editor(page).press('Control+a')
  await page.keyboard.press('Control+c')
  const formats = await page.evaluate(async () => (await navigator.clipboard.read()).flatMap(item => [...item.types]))
  expect(formats).toEqual(expect.arrayContaining(['text/html', 'text/plain']))
  await page.goto(url(baseURL, 'F03'))
  await editor(page).press('Control+v')
  await expect(table(page).locator('tr')).toHaveCount(f01.dimensions[0])
  expect(await values(page)).toEqual(actual)
  await page.goto(address)
  expect(await draft(page, 'F01')).toBe(sourceSnapshot)
  await capture(info, 'f01-native', { formats, cells: f01.positions, mismatches, blankVsEmpty: 'UNSUPPORTED', typedCells: 'UNSUPPORTED' })
  await page.goto(url(baseURL, 'F11'))
  await paste(page, '', expected.map(row => row.join('\t')).join('\n'))
  await expect(table(page)).toHaveCount(0)
  await expect(editor(page)).toContainText('Alpha')
})

test('I8-V04 observes F02 merged topology and edits the native selection with undo and restore', async ({ page, baseURL }, info) => {
  await page.goto(url(baseURL, 'F02'))
  await load(page)
  const readStructure = () => table(page).evaluate(node => {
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
          for (let x = col; x < col + cell.colSpan; x++) {
            if (grid[y][x]) throw new Error('Overlap')
            grid[y][x] = id
          }
        }
      }
    }
    return { topology: grid.map(row => row.join(' ')), anchors }
  })
  const structure = await readStructure()
  expect(structure.topology).toEqual(f02.topology)
  expect(structure.anchors).toEqual(Object.fromEntries(Object.entries(f02.anchorValues).map(([id, value]) => [id, String(value)])))
  const count = table(page).locator('td,th')
  const menu = page.getByLabel('표', { exact: true })
  await count.first().locator('p').click()
  await menu.selectOption({ label: '셀 분할' })
  await expect(count).toHaveCount(21)
  const from = await table(page).locator('tr').nth(0).locator('td,th').first().boundingBox()
  const to = await table(page).locator('tr').nth(1).locator('td,th').nth(1).boundingBox()
  await page.mouse.move(from!.x + 10, from!.y + 10)
  await page.mouse.down()
  await page.mouse.move(to!.x + 10, to!.y + 10, { steps: 8 })
  await page.mouse.up()
  await expect(table(page).locator('.selectedCell')).toHaveCount(4)
  await menu.selectOption({ label: '셀 병합' })
  await expect(count).toHaveCount(f02.anchors)
  await page.getByRole('button', { name: '실행 취소', exact: true }).click()
  await expect(count).toHaveCount(21)
  await page.getByRole('button', { name: '다시 실행', exact: true }).click()
  await expect(count).toHaveCount(f02.anchors)
  await count.last().locator('p').click()
  await menu.selectOption({ label: '아래에 행 추가' })
  await expect(table(page).locator('tr')).toHaveCount(6)
  await menu.selectOption({ label: '오른쪽에 열 추가' })
  await expect(table(page).locator('tr').last().locator('td,th')).toHaveCount(6)
  await count.last().locator('p').click()
  await menu.selectOption({ label: '열 삭제' })
  await count.last().locator('p').click()
  await menu.selectOption({ label: '행 삭제' })
  await expect(table(page).locator('tr')).toHaveCount(5)
  expect(await readStructure()).toEqual(structure)
  // ProseMirror's own column handle updates the column's native width.
  const column = table(page).locator('tr').last().locator('td,th').nth(f02.width.col)
  await column.scrollIntoViewIfNeeded()
  const box = (await column.boundingBox())!
  const edge = box.x + box.width - 1
  const mid = box.y + box.height / 2
  await page.mouse.move(edge, mid)
  await expect(table(page).locator('.column-resize-handle').first()).toBeAttached()
  await page.mouse.down()
  await page.mouse.move(edge + f02.width.cssPx - Math.round(box.width), mid, { steps: 5 })
  await page.mouse.up()
  expect(Number(await column.getAttribute('colwidth'))).toBeCloseTo(f02.width.cssPx, -1)
  await column.locator('p').click()
  const beforeHeaders = await table(page).locator('th').count()
  await menu.selectOption({ label: '머리글 행 전환' })
  expect(await table(page).locator('th').count()).toBeLessThan(beforeHeaders)
  await expect(table(page).locator('tr').first().locator('th')).toHaveCount(0)
  await page.getByRole('button', { name: '실행 취소', exact: true }).click()
  expect(await table(page).locator('th').count()).toBe(beforeHeaders)
  await expect(table(page).locator('tr').first().locator('th').first()).toHaveAttribute('rowspan', '2')
  const snapshot = await draft(page, 'F02')
  expect(snapshot).not.toBeNull()
  await page.reload()
  await expect(table(page).locator('tr')).toHaveCount(5)
  expect(await draft(page, 'F02')).toBe(snapshot)
  await page.screenshot({ path: info.outputPath('merged-table.png') })
})

test('I8-V05 distinguishes retained F03 text styles from unsupported cell attributes', async ({ page, context, baseURL }, info) => {
  const address = url(baseURL, 'F03')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(address).origin })
  await page.goto(address)
  const css = 'text-align:center;vertical-align:middle;white-space:normal;background-color:#edf3f7;' +
    'border-top:1px solid #223344;border-right:1px dashed #223344;border-bottom:1px double #223344;border-left:1px dotted #223344'
  const format = f03.styleAttributes
  const columns = '<colgroup>' + f03Input.colWidths.map(width => '<col width="' + width + '">').join('') + '</colgroup>'
  const html = '<table>' + columns + '<tr style="height:28px"><td style="' + css + '"><p style="text-align:center"><span style="font-family:' +
    f03Input.cells[0].style!.fontFamily + ';font-size:11pt;color:#172938"><strong><em><u>Styled</u></em></strong></span></p></td>' +
    '<td>12.5%</td></tr><tr style="height:20px"><td></td><td>Plain</td></tr></table>'
  expect(f03Input.colWidths).toEqual(format['col-width'])
  await paste(page, html)
  expect(await values(page)).toEqual([['Styled', '12.5%'], ['', 'Plain']])
  const cell = table(page).locator('td').first()
  const readStyle = () => cell.evaluate(node => {
    const element = node as HTMLElement
    const mark = element.querySelector('span')!
    const paragraph = element.querySelector('p')!
    return {
      font: mark.style.fontFamily, size: mark.style.fontSize, color: getComputedStyle(mark).color, bold: !!node.querySelector('strong'),
      italic: !!node.querySelector('em'), underline: !!node.querySelector('u'), strike: !!node.querySelector('s'),
      fill: element.style.backgroundColor, borders: [element.style.borderTop, element.style.borderRight, element.style.borderBottom, element.style.borderLeft],
      align: paragraph.style.textAlign, vertical: element.style.verticalAlign, wrap: element.style.whiteSpace,
      rowHeight: node.parentElement!.style.height, widths: [...node.closest('table')!.querySelectorAll('col')].map(col => col.style.width),
      numberFormat: element.getAttribute('data-number-format'),
    }
  })
  const actual = await readStyle()
  expect(actual).toMatchObject({
    font: format['font-family'], size: '11pt', color: 'rgb(23, 41, 56)', bold: format['font-weight'] === 'bold',
    italic: format.italic, underline: format.underline, strike: format.strike, fill: '',
    borders: ['', '', '', ''], align: format.align, vertical: '', wrap: '', rowHeight: '', numberFormat: null,
  })
  await editor(page).press('Control+a')
  await page.keyboard.press('Control+c')
  await page.goto(url(baseURL, 'F01'))
  await editor(page).press('Control+v')
  await expect(table(page).locator('tr')).toHaveCount(2)
  expect(await values(page)).toEqual([['Styled', '12.5%'], ['', 'Plain']])
  const copied = await readStyle()
  expect(copied).toEqual(actual)
  await page.goto(address)
  page.once('dialog', dialog => void dialog.accept())
  await load(page)
  const webSeed = await readStyle()
  expect(webSeed).toMatchObject({
    font: format['font-family'], size: '11pt', bold: true, italic: true, underline: true,
    widths: f03Input.colWidths.map(width => width + 'px'),
  })
  await capture(info, 'f03-native', { pasted: actual, copied, webSeed })
})

test('I8-V06 records exact F04 display text and F05 native HTML and TSV differences', async ({ page, baseURL }, info) => {
  await page.goto(url(baseURL, 'F04'))
  function displayOf(value: CellValue): string {
    if (value.displayText !== undefined) return value.displayText
    if ('value' in value) return String(value.value)
    if (value.kind === 'date') return value.originalText ?? value.iso ?? String(value.serial)
    if (value.kind === 'error') return '#DIV/0!'
    if (value.kind === 'formula') return displayOf(value.cached)
    return ''
  }
  const display = f04Input.cells.map(cell => displayOf(cell.value as CellValue))
  const input = Array.from({ length: 3 }, (_, row) => display.slice(row * 5, row * 5 + 5))
  const expected = f04.values.map(row => row.map(value => String(value ?? '')))
  expected[0][4] = f04.display.E1
  expect(input).toEqual(expected)
  await paste(page, tabular(input))
  await expect(page.getByRole('alert')).toContainText('안전한 텍스트 또는 표')
  await expect(table(page)).toHaveCount(0)
  await paste(page, tabular(input.slice(0, 2)))
  expect(await values(page)).toEqual(expected.slice(0, 2))
  page.once('dialog', dialog => void dialog.accept())
  await load(page)
  expect(await values(page)).toEqual(expected)
  await page.goto(url(baseURL, 'F05'))
  await paste(page, f05Html)
  const actual = await values(page)
  expect(actual[0]).toEqual(f05.values[0])
  expect(actual[1][3]).toEqual(f05.values[1][3])
  const changed = actual[1].flatMap((text, index) => text !== f05.values[1][index] ? [index] : [])
  expect(changed).toEqual([0, 1, 2])
  await page.goto(url(baseURL, 'F01'))
  await paste(page, '', f05Tsv)
  await expect(table(page)).toHaveCount(0)
  await expect(editor(page)).toContainText('tiếng Việt')
  await capture(info, 'f04-f05-native', { display: 'leading zero and long identifiers retained as text',
    dateSystems: 'UNSUPPORTED', htmlControlCharacterColumnsChanged: changed, plainTsv: 'paragraphs' })
})

test('I8-V07 keeps semantic F06 headings and official outline targets through an edit and undo', async ({ page, context, baseURL }, info) => {
  const address = url(baseURL, 'F06')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(address).origin })
  await page.goto(address)
  const outline = page.getByRole('navigation', { name: '문서 개요' })
  const toggle = page.getByRole('button', { name: '문서 개요', exact: true })
  await expect(toggle).toBeVisible()
  if (await toggle.getAttribute('aria-expanded') === 'false') await toggle.click()
  await expect(outline).toContainText('제목이 없습니다.')
  await load(page)
  const headings = editor(page).locator('h1,h2,h3,h4,h5,h6')
  expect(await headings.evaluateAll(items => items.map(node => [Number(node.tagName.slice(1)), node.textContent]))).toEqual(f06.headings)
  expect(await headings.evaluateAll(items => items.map(node => node.id))).toEqual(f06.tocTargets)
  const items = outline.getByRole('button')
  await expect(items).toHaveCount(f06.headings.length)
  const depth = await outline.locator('li').evaluateAll(nodes => nodes.map(node => Number((node as HTMLElement).dataset.depth)))
  const parents: Record<string, string | null> = {}
  for (const [i, id] of f06.tocTargets.entries()) {
    const parent = depth.findLastIndex((value, j) => j < i && value < depth[i])
    parents[id] = parent < 0 ? null : f06.tocTargets[parent]
  }
  expect(parents).toEqual(f06.parents)
  await outline.getByRole('button', { name: '범위', exact: true }).last().click()
  await expect.poll(() => page.evaluate(() => getSelection()?.anchorNode?.parentElement?.id)).toBe('h-next')
  await page.keyboard.press('Home')
  await page.keyboard.insertText('변경 ')
  await expect(outline).toContainText('변경 범위')
  await page.getByRole('button', { name: '실행 취소', exact: true }).click()
  await expect(outline.getByRole('button', { name: '범위', exact: true })).toHaveCount(2)
  await page.getByRole('button', { name: '다시 실행', exact: true }).click()
  await expect(outline).toContainText('변경 범위')
  const before = await draft(page, 'F06')
  await page.reload()
  await expect(outline).toContainText('변경 범위')
  expect(await draft(page, 'F06')).toBe(before)

  // Observe the native cut at the trailing heading boundary, then restore a clean draft.
  await outline.getByRole('button', { name: '변경 범위', exact: true }).click()
  await headings.last().evaluate(node => {
    const range = document.createRange()
    range.selectNode(node)
    getSelection()!.removeAllRanges()
    getSelection()!.addRange(range)
  })
  await page.keyboard.press('Control+x')
  await expect(headings.last()).toHaveText('')
  await expect(items).toHaveCount(6)
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('변경 범위')
  page.once('dialog', dialog => void dialog.accept())
  await load(page)
  await editor(page).locator('#h-2').click()
  await page.keyboard.press('Home')
  await page.keyboard.press('Shift+End')
  await page.keyboard.insertText('변경 범위')
  await page.getByLabel('문단 유형', { exact: true }).selectOption({ label: '제목 3' })
  await expect(editor(page).locator('h3#h-2')).toHaveText(f06.updatedHeading[1] as string)

  // Use the same native draft restore entry point for the fixed reordered snapshot.
  await page.evaluate(key => {
    const saved = JSON.parse(sessionStorage.getItem(key)!)
    const blocks: { attrs?: { id?: string } }[] = saved.content.content
    const index = blocks.findIndex(node => node.attrs?.id === 'h-next')
    const [moved] = blocks.splice(index, 1)
    blocks.splice(blocks.findIndex(node => node.attrs?.id === 'h-2'), 0, moved)
    sessionStorage.setItem(key, JSON.stringify(saved))
  }, key('F06'))
  await page.reload()
  await expect(items).toHaveCount(7)
  const moved = await headings.evaluateAll(items => items.map(node => node.id))
  expect(moved).toEqual(f06.updated)
  const updatedDepth = await outline.locator('li').evaluateAll(nodes => nodes.map(node => Number((node as HTMLElement).dataset.depth)))
  const updatedParents = Object.fromEntries(moved.map((id, i) => {
    const parent = updatedDepth.findLastIndex((value, j) => j < i && value < updatedDepth[i])
    return [id, parent < 0 ? null : moved[parent]]
  }))
  expect(updatedParents).toEqual(f06.updatedParents)
  await capture(info, 'f06-native-outline', { headingCount: moved.length, reorderedSnapshot: 'observed',
    trailingHeadingCut: 'empty heading retained', updatedParents: Object.keys(updatedParents).length })
  await page.screenshot({ path: info.outputPath('headings-outline.png'), fullPage: true })
})

test('I8-V08 renders official F06 marks, local image and safe link in reading mode', async ({ page, baseURL }, info) => {
  await page.goto(url(baseURL, 'F06'))
  await load(page)
  await expect(editor(page).locator('ol li')).toHaveText(f06.formats['ordered-list'].map(String))
  await expect(editor(page).locator('ul li')).toHaveText(f06.formats['unordered-list'])
  await expect(editor(page).locator('blockquote')).toHaveText(f06.formats.quote)
  for (const tag of ['strong', 'em', 'u', 's']) await expect(editor(page).locator(tag)).toHaveCount(1)
  await expect(editor(page).locator('a')).toHaveAttribute('href', f06.formats.link)
  const image = editor(page).getByRole('img', { name: '합성 이미지' })
  await expect(image).toBeVisible()
  expect(await image.evaluate(node => [(node as HTMLImageElement).naturalWidth, (node as HTMLImageElement).naturalHeight])).toEqual(f06.imageSize)
  await expect(editor(page)).toContainText('합성 첨부')
  const before = await draft(page, 'F06')
  const toggle = page.getByRole('button', { name: '읽기 모드' })
  await toggle.click()
  await expect(editor(page)).toHaveAttribute('aria-readonly', 'true')
  await expect(page.getByRole('button', { name: '굵게', exact: true })).toBeDisabled()
  await toggle.click()
  await expect(editor(page)).toBeEditable()
  expect(await draft(page, 'F06')).toBe(before)
  await capture(info, 'f06-native', { image: 'local synthetic PNG', attachment: 'label only',
    font: await editor(page).locator('span').filter({ hasText: '합성 텍스트' }).evaluate(node => (node as HTMLElement).style.font) })
})

test('I8-V09 reads the legacy draft and rejects altered native schema without replacing saved bytes', async ({ page, baseURL }) => {
  const address = url(baseURL, 'F06')
  await page.goto(address)
  const fixture = getDocANativeCase('F06-C01')!
  const legacy = { schemaVersion: 1, engineId: 'DOC-A', engineVersion: '3.35.1', mode: 'NATIVE',
    kind: 'document', fixture: { caseId: fixture.caseId, fixtureVersion: fixture.fixtureVersion, hash: fixture.hash }, revision: 'r5',
    content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '이전 초안' }] }] } }
  const store = (value: unknown) => page.evaluate(({ key, raw }) => sessionStorage.setItem(key, raw),
    { key: key('F06'), raw: JSON.stringify(value) })
  await store(legacy)
  await page.reload()
  await expect(editor(page)).toHaveText('이전 초안')
  expect(await draft(page, 'F06')).toBe(JSON.stringify(legacy))
  for (const malformed of [{ ...legacy, mode: 'EXTENDED' }, { ...legacy, engineVersion: '0.0.0' },
    { ...legacy, fixture: { ...legacy.fixture, hash: '0'.repeat(64) } }, { ...legacy, revision: 'r0' },
    { ...legacy, content: { type: 'doc', content: [{ type: 'paragraph', attrs: { unknown: true } }] } },
    { ...legacy, fixture: { ...legacy.fixture, caseId: 'F01-C01' } },
    { ...legacy, content: { type: 'doc', content: [{ type: 'notANode' }] } },
    { ...legacy, content: { type: 'doc', content: [{ type: 'table', content: [{ type: 'tableRow', content: [{
      type: 'tableCell', attrs: { rowspan: 2, colspan: 1, colwidth: null },
      content: [{ type: 'paragraph', attrs: { textAlign: null } }],
    }] }] }] } }]) {
    await store(malformed)
    await page.reload()
    await expect(editor(page)).toHaveAttribute('contenteditable', 'false')
    expect(await draft(page, 'F06')).toBe(JSON.stringify(malformed))
  }
})

test('I8-V10 keeps edit selection and drafts through responsive outline, feedback and Chromium composition', async ({ page, context, baseURL }, info) => {
  await page.goto(url(baseURL, 'F06'))
  await load(page)
  for (const width of [390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 850 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: info.outputPath('native-' + width + '.png') })
  }
  await editor(page).locator('p').first().click({ button: 'right' })
  await page.keyboard.press('Escape')
  await editor(page).locator('p').first().click()
  await page.keyboard.press('End')
  const cdp = await context.newCDPSession(page)
  await cdp.send('Input.imeSetComposition', { text: 'ㅎ', selectionStart: 1, selectionEnd: 1 })
  await cdp.send('Input.imeSetComposition', { text: '한', selectionStart: 1, selectionEnd: 1 })
  await cdp.send('Input.insertText', { text: '한' })
  await expect(editor(page)).toContainText(f06.paragraph + '한')
  await cdp.detach()
  await expect.poll(() => draft(page, 'F06')).toContain(f06.paragraph + '한')
  const original = await draft(page, 'F06')
  await page.getByRole('button', { name: '문서 개요', exact: true }).click()
  await page.getByRole('button', { name: '구성 요소 피드백' }).click()
  await page.getByRole('menuitem', { name: '이 구성 요소 피드백' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  expect(await draft(page, 'F06')).toBe(original)
})

test('I8-V11 rejects frozen F11 clipboard hazards and refuses formula-like copy without mutating the draft', async ({ page, context, baseURL }, info) => {
  const address = url(baseURL, 'F11')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(address).origin })
  const offsite: string[] = []
  page.on('request', request => { if (!request.url().startsWith(new URL(address).origin)) offsite.push(request.url()) })
  await page.goto(address)
  await load(page)
  const original = await draft(page, 'F11')
  expect(original).not.toBeNull()
  for (const html of f11.markup) {
    await paste(page, html)
    await expect(page.getByRole('alert')).toContainText('안전한 텍스트 또는 표')
    expect(await draft(page, 'F11')).toBe(original)
  }
  for (const plain of [...f11.formulas, 'A'.repeat(2 * 1024 * 1024 + 1)]) {
    await paste(page, '', plain)
    await expect(page.getByRole('alert')).toContainText('안전한 텍스트 또는 표')
    expect(await draft(page, 'F11')).toBe(original)
  }
  await page.evaluate(() => navigator.clipboard.writeText('unchanged'))
  await editor(page).press('Control+a')
  await page.keyboard.press('Control+c')
  await expect(page.getByRole('alert')).toContainText('복사를 차단했습니다')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('unchanged')
  await page.getByRole('button', { name: '읽기 모드' }).click()
  await editor(page).evaluate(node => {
    const range = document.createRange()
    range.selectNodeContents(node.querySelector('p')!)
    getSelection()!.removeAllRanges()
    getSelection()!.addRange(range)
  })
  await page.keyboard.press('Control+c')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('unchanged')
  expect(offsite).toEqual([])
  await capture(info, 'f11-native', { blockedHtml: f11.markup.length, blockedFormula: f11.formulas.length, outbound: offsite.length })
})

test('I8-V12 measures F10 fixture load, paste, edit, undo, save and restore', async ({ page, baseURL }, info) => {
  test.setTimeout(180000)
  const address = url(baseURL, 'F10')
  const runs = []
  await page.addInitScript(key => {
    const setItem = Storage.prototype.setItem
    Storage.prototype.setItem = function (name, value) {
      if (this !== sessionStorage || name !== key) return setItem.call(this, name, value)
      const start = performance.now()
      setItem.call(this, name, value)
      performance.measure('doc-a-draft-write', { start, end: performance.now() })
    }
  }, key('F10'))
  page.on('dialog', dialog => void dialog.accept())
  const cdp = await page.context().newCDPSession(page)
  for (const [rows, cols, sampleCount, size] of [[50, 20, 30, 0], [500, 20, 5, 1]]) {
    const input = [...coordinateCells(rows, cols)]
    const text = (index: number) => {
      const cell = input[index].value
      return cell.kind === 'number' ? String(cell.value) : ''
    }
    const htmlRows = Array.from({ length: rows }, (_, row) => Array.from({ length: cols }, (_, col) => {
      const index = row * cols + col
      const value = escape(text(index))
      const style = input[index].style
      const styled = value && style ? '<span style="color:' + style.color + '"><strong>' + value + '</strong></span>' : value
      return '<td>' + styled + '</td>'
    }).join(''))
    const html = '<table><tbody>' + htmlRows.map(row => '<tr>' + row + '</tr>').join('') + '</tbody></table>'
    const styledIndex = input.findIndex(cell => cell.style?.weight === 'bold' && cell.value.kind === 'number')
    const samples = []
    const initialHeap = (await cdp.send('Runtime.getHeapUsage')).usedSize
    for (let n = 0; n < sampleCount + 3; n++) {
      await page.goto(address)
      await page.evaluate(key => sessionStorage.removeItem(key), key('F10'))
      await page.reload()
      if (size) await page.getByLabel('표 크기').selectOption(String(size))
      const loadMs = await page.getByRole('button', { name: '평가 원본 열기' }).evaluate(async button => {
        const start = performance.now()
        ;(button as HTMLButtonElement).click()
        await new Promise(requestAnimationFrame)
        return performance.now() - start
      })
      expect(await table(page).locator('td').count()).toBe(f10.positions[size])
      expect(await table(page).locator('td').last().textContent()).toBe(String(f10.finalValues[size]))
      if (n === 0) await expect(table(page).locator('td').nth(styledIndex).locator('strong')).toHaveText(text(styledIndex))
      const saved = await draft(page, 'F10')
      const saveMs = await page.evaluate(() => performance.getEntriesByName('doc-a-draft-write').at(-1)?.duration ?? null)
      if (!saved) await expect(page.getByRole('alert')).toContainText('초안을 저장할 수 없습니다')
      await table(page).locator('td').nth(1).click()
      await page.keyboard.press('End')
      const editStart = performance.now()
      await page.keyboard.insertText('x')
      await expect(table(page).locator('td').nth(1)).toHaveText('1x')
      const editMs = performance.now() - editStart
      const undoStart = performance.now()
      await page.keyboard.press('Control+z')
      await expect(table(page).locator('td').nth(1)).toHaveText('1')
      const undoMs = performance.now() - undoStart
      const savedAfterUndo = await draft(page, 'F10')
      const restoreStart = performance.now()
      await page.reload()
      if (savedAfterUndo) await expect(table(page).locator('td').last()).toHaveText(String(f10.finalValues[size]))
      else await expect(table(page)).toHaveCount(0)
      const restoreMs = savedAfterUndo ? performance.now() - restoreStart : null
      await page.evaluate(key => sessionStorage.removeItem(key), key('F10'))
      await page.reload()
      const pasteStart = performance.now()
      await paste(page, html)
      await expect(table(page).locator('td').last()).toHaveText(String(f10.finalValues[size]))
      const pasteMs = performance.now() - pasteStart
      if (n === 0) await expect(table(page).locator('td').nth(styledIndex).locator('strong')).toHaveText(text(styledIndex))
      const heapBytes = (await cdp.send('Runtime.getHeapUsage')).usedSize
      if (n >= 3) samples.push({ loadMs, pasteMs, editMs, undoMs, saveMs, restoreMs,
        savedBytes: saved ? new TextEncoder().encode(saved).length : null, heapBytes })
    }
    expect(samples).toHaveLength(sampleCount)
    runs.push({ rows, cols, warmups: 3, initialHeap, samples })
  }
  await cdp.detach()
  await page.goto(address)
  await page.evaluate(key => sessionStorage.removeItem(key), key('F10'))
  await page.reload()
  await load(page)
  const small = await draft(page, 'F10')
  expect(small).not.toBeNull()
  await page.getByLabel('표 크기').selectOption('1')
  await load(page)
  await expect(page.getByRole('alert')).toContainText('초안을 저장할 수 없습니다')
  expect(await draft(page, 'F10')).toBe(small)
  await page.reload()
  await expect(table(page).locator('td').last()).toHaveText(String(f10.finalValues[0]))
  await capture(info, 'f10-native-performance', runs)
})
