import { createClipboardAdapter } from '@bm/exchange'
import { readPaste, readTransfer, writeCopy } from '@bm/exchange/browser'

const adapter = createClipboardAdapter({ kind: 'EXCEL', evidence: 'SYNTHETIC' })
const control = document.querySelector('textarea')!
control.addEventListener('paste', event => {
  const result = readPaste(event, 'EXCEL', 'granted')
  control.dataset.gate = result.ok ? 'PASS' : result.error.code
  if (event.isTrusted || !event.clipboardData) return
  const payload = readTransfer(event.clipboardData, 'EXCEL')
  if (!payload.ok) {
    control.dataset.result = payload.error.code
    control.dataset.path = 'transport:' + payload.error.path.join('.')
    return
  }
  const output = adapter.extract(payload.value, 'EXTENDED')
  control.dataset.path = output.ok ? '' : 'extract:' + output.error.path.join('.')
  control.dataset.result = output.ok ? JSON.stringify(output.value.table.cells.map(cell => cell.value)) : output.error.code
})
control.addEventListener('copy', event => {
  const result = writeCopy(event, {} as never, 'EXTENDED', 'denied')
  control.dataset.write = result.ok ? 'PASS' : result.error.code
})
