import { expect, test } from '@playwright/test'
import { build } from 'vite'

const surface = '<textarea aria-label="Clipboard synthetic surface">Original</textarea>'

test('I12-V09 checks Chromium clipboard transport, trusted gestures and permission without mounting engines', async ({ page, context, baseURL }) => {
  const output = await build({
    configFile: false, logLevel: 'silent',
    build: { write: false, lib: { entry: 'tests/e2e/support/clipboard-harness.ts', name: 'ClipboardProbe', formats: ['iife'] },
      minify: false, target: 'es2023' },
  })
  const bundle = Array.isArray(output) ? output[0] : output
  if (!bundle || !('output' in bundle)) throw new Error('Clipboard test bundle missing')
  const chunk = bundle.output.find(item => item.type === 'chunk')
  if (!chunk || chunk.type !== 'chunk') throw new Error('Clipboard test script missing')
  await page.route('**/clipboard-harness.js', route => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: chunk.code }))
  await page.route('**/clipboard-harness', route => route.fulfill({
    contentType: 'text/html; charset=utf-8', headers: { 'Content-Security-Policy': "default-src 'none'; script-src 'self'" },
    body: surface + '<script src="/clipboard-harness.js"></script>',
  }))
  const requests: string[] = []
  page.on('request', request => requests.push(request.url()))
  await page.goto(baseURL + '/clipboard-harness')
  const input = page.getByRole('textbox')
  expect(await page.evaluate(() => window.isSecureContext)).toBe(true)

  const first = await input.evaluate(node => {
    const transfer = new DataTransfer()
    transfer.setData('text/html', '<table><tr><td>x&amp;y</td><td>한글</td></tr></table>')
    transfer.setData('text/plain', 'x&y\t한글')
    const event = new ClipboardEvent('paste', { clipboardData: transfer, bubbles: true, cancelable: true })
    node.dispatchEvent(event)
    return { cancelled: event.defaultPrevented, original: transfer.getData('text/plain'), originalHtml: transfer.getData('text/html') }
  })
  expect(first).toEqual({ cancelled: false, original: 'x&y\t한글', originalHtml: '<table><tr><td>x&amp;y</td><td>한글</td></tr></table>' })
  await expect(input).toHaveAttribute('data-gate', 'ORDER')
  expect(await input.getAttribute('data-result'), await input.getAttribute('data-path') ?? '').toMatch(/x&y.*한글/)
  await expect(input).toHaveValue('Original')

  await input.evaluate(node => {
    const transfer = new DataTransfer()
    transfer.setData('text/html', '<table><tr><td><img src="https://fixture.invalid/x"></td></tr></table>')
    transfer.setData('text/plain', 'ignored')
    node.dispatchEvent(new ClipboardEvent('paste', { clipboardData: transfer, bubbles: true }))
  })
  await expect(input).toHaveAttribute('data-result', 'UNSAFE')
  await input.selectText()
  await page.keyboard.press('Control+c')
  await expect(input).toHaveAttribute('data-write', 'BLOCKED')

  const insecure = await context.newPage()
  try {
    expect(await insecure.evaluate(() => window.isSecureContext)).toBe(false)
    await insecure.setContent(surface)
    await insecure.addScriptTag({ content: chunk.code })
    const control = insecure.getByRole('textbox')
    await control.evaluate(node => node.dispatchEvent(new ClipboardEvent('paste', { bubbles: true })))
    await expect(control).toHaveAttribute('data-gate', 'UNSUPPORTED')
  } finally { await insecure.close() }
  expect(requests.every(url => new URL(url).origin === baseURL)).toBe(true)
})
