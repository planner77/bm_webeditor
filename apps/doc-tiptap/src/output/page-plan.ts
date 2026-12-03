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
export function renderOutputHtml(blocks: readonly string[], breaks: readonly number[], page?: number): string {
  const ranges = planOutputPages(blocks.length, breaks)
  if (page !== undefined && (!Number.isSafeInteger(page) || page < 0 || page >= ranges.length)) throw new Error('INVALID_PAGE')
  const bytes = blocks.reduce((size, block) => size + new TextEncoder().encode(block).byteLength, 0)
  if (bytes > maxOutputBytes) throw new Error('LIMIT')
  const sections = (page === undefined ? ranges : [ranges[page]!]).map(range =>
    '<section class="output-page">' + blocks.slice(range.start, range.end).join('') + '</section>').join('')
  return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>문서 출력 미리보기</title><style>' +
    '@page{size:A4;margin:14mm}html{color:#222;background:white;font:14px/1.5 sans-serif}body{margin:0}*{box-sizing:border-box}h1,h2,h3,h4,h5,h6{break-after:avoid;margin:.85em 0 .35em;line-height:1.35}h1{font-size:1.5em}h2{font-size:1.35em}h3{font-size:1.25em}h4{font-size:1.15em}h5{font-size:1.075em}h6{font-size:1em}p,td,th,pre{overflow-wrap:anywhere;white-space:pre-wrap}table{border-collapse:collapse;max-width:100%;width:100%;table-layout:fixed}td,th{border:1px solid #aaa;padding:5px;vertical-align:top}th{background:#e8eef0}tr{break-inside:avoid}thead{display:table-header-group}section{min-width:0} .output-page+.output-page{break-before:page} @media screen{.output-page{margin:12px;padding:18px;border:1px solid #ccc}}' +
    '</style></head><body>' + sections + '</body></html>'
}
