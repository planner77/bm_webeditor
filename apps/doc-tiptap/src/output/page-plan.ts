// #22: 출력용 경계만 계산한다. 원본 편집기에는 쓰지 않는다.
export const maxOutputBlocks = 1000
export const maxOutputBytes = 2 * 1024 * 1024
export const maxOutputPages = 100
export type PageRange = { start: number; end: number }

export function planOutputPages(blockCount: number, breaks: readonly number[]): PageRange[] {
  if (!Number.isSafeInteger(blockCount) || blockCount < 1 || blockCount > maxOutputBlocks || breaks.length >= maxOutputPages) throw new Error('LIMIT')
  if (breaks.some(index => !Number.isSafeInteger(index) || index <= 0 || index >= blockCount) || new Set(breaks).size !== breaks.length) throw new Error('INVALID_BREAK')
  const edges = [0, ...[...breaks].sort((a, b) => a - b), blockCount]
  return edges.slice(0, -1).map((start, index) => ({ start, end: edges[index + 1]! }))
}

// blocks는 #20 checkedHtml을 통과하고 링크/이미지 정책을 적용한 fragment만 전달한다.
export function renderOutputHtml(blocks: readonly string[], breaks: readonly number[], stylesheet: string, page?: number): string {
  if (!/^\/(?!\/)[A-Za-z0-9_./-]+\.css$/.test(stylesheet)) throw new Error('INVALID_STYLESHEET')
  const ranges = planOutputPages(blocks.length, breaks)
  if (page !== undefined && (!Number.isSafeInteger(page) || page < 0 || page >= ranges.length)) throw new Error('INVALID_PAGE')
  const bytes = blocks.reduce((size, block) => size + new TextEncoder().encode(block).byteLength, 0)
  if (bytes > maxOutputBytes) throw new Error('LIMIT')
  const sections = (page === undefined ? ranges : [ranges[page]!]).map(range =>
    '<section class="output-page">' + blocks.slice(range.start, range.end).join('') + '</section>').join('')
  return '<!doctype html><html lang="ko"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'self\'; ' +
    'style-src-attr \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">' +
    '<title>문서 출력 미리보기</title><link rel="stylesheet" href="' + stylesheet + '">' +
    '</head><body>' + sections + '</body></html>'
}
