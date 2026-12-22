import {fail, limits, structure} from './structure.mjs'
export {ModelError, limits} from './structure.mjs'

function reserve(grid, width, row, cell, path) {
  if (row + cell.rowspan > grid.length / width || cell.col + cell.colspan > width)
    fail('SPAN', path)
  for (let r = row; r < row + cell.rowspan; r++) {
    for (let c = cell.col; c < cell.col + cell.colspan; c++) {
      const i = r * width + c
      if (grid[i]) fail('OVERLAP', path)
      grid[i] = 1
    }
  }
}

function checkLink(href, path) {
  // URL parsing discards empty userinfo. Check the original authority before parsing.
  if (/^https?:\/\/(?:[/?#]|[^/?#]*@)/.test(href)) fail('LINK', path)
  let url
  try { url = new URL(href) } catch { fail('LINK', path) }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) fail('LINK', path)
}

function unique(set, key, code, path) {
  if (set.has(key)) fail(code, path)
  set.add(key)
}

function semantics(doc, base, manifest) {
  const ids = new Set()
  const used = new Set()
  const refs=new Set(),definitions=new Set()
  let area = 0
  let length = 0
  function article(nodes, path, inCell = false) {
    nodes.forEach((block, i) => {
      const p = path + '[' + i + ']'
      unique(ids, block.id, 'ID', p + '.id')
      if(block.type==='notes'){
        if(i===0||block!==doc.blocks.at(-1))fail('NOTES',p)
        for(const definition of block.definitions)unique(definitions,definition.noteId,'NOTE_ID',p)
        article(block.definitions,p+'.definitions')
      }
      if (block.type === 'codeBlock') length += block.text.length
      for (const [j, run] of (block.content ?? []).entries()) {
        if(run.type==='noteRef')unique(refs,run.noteId,'NOTE_REF',p)
        const types = new Set()
        length += run.type === 'text' ? run.text.length : 1
        run.marks?.forEach((mark, k) => {
          const m = p + '.content[' + j + '].marks[' + k + ']'
          unique(types, mark.type, 'MARK', m)
          if(types.has('superscript')&&types.has('subscript'))fail('MARK',m)
          if (block.noteId&&mark.type==='link')fail('NOTE_LINK',m)
          if (mark.type === 'link') checkLink(mark.href, m + '.href')
        })
      }
      if (length > limits.text) fail('TEXT', p)
      if (block.type === 'quote') article(block.blocks, p + '.blocks', inCell)
      if (block.type === 'list') {
        if (block.kind !== 'ordered' && Object.hasOwn(block, 'start')) fail('LIST', p + '.start')
        block.items.forEach((item, j) => {
          const q = p + '.items[' + j + ']'
          unique(ids, item.id, 'ID', q + '.id')
          if ((block.kind === 'task') !== Object.hasOwn(item, 'checked')) fail('LIST', q)
          article(item.blocks, q + '.blocks', inCell)
        })
      }
      if (block.type === 'table' || block.type === 'tableRef') {
        if (inCell) fail('NESTED_TABLE', p)
        if (block.type === 'tableRef') return
        const width = block.columns.length
        const size = width * block.rows.length
        area += size
        if (area > limits.cells) fail('AREA', p)
        const grid = new Uint8Array(size)
        block.rows.forEach((row, r) => {
          const q = p + '.rows[' + r + ']'
          unique(ids, row.id, 'ID', q + '.id')
          row.cells.forEach((cell, c) => {
            const at = q + '.cells[' + c + ']'
            unique(ids, cell.id, 'ID', at + '.id')
            reserve(grid, width, r, cell, at)
            article(cell.blocks, at + '.blocks', true)
          })
        })
        if (grid.includes(0)) fail('HOLE', p)
      }
      if (block.type === 'image' || block.type === 'attachment') {
        if (manifest && !manifest.has(block.assetId)) fail('ASSET', p + '.assetId')
        if (manifest && block.type === 'image' && !manifest.get(block.assetId).startsWith('image/'))
          fail('MEDIA', p + '.assetId')
        used.add(block.assetId)
      }
    })
  }
  article(doc.blocks, base + '.blocks')
  if(refs.size!==definitions.size||[...refs].some(id=>!definitions.has(id)))fail('NOTE_PAIR',base)
  if (manifest && used.size !== manifest.size) fail('UNUSED_ASSET', '$.assets')
}

function field(value, key) {
  return value && Object.getOwnPropertyDescriptor(value, key)?.value
}

// The host still has to resolve assets and pinned snapshots under its own access policy.
export function validateDocument(doc) {
  if (field(doc, 'format') !== 'bm.document') fail('FORMAT', '$.format')
  if (![1,2].includes(field(doc, 'schemaVersion'))) fail('VERSION', '$.schemaVersion')
  structure(doc, 'document',doc.schemaVersion)
  semantics(doc, '$')
}

export function validateFile(file) {
  if (field(file, 'format') !== 'bm.file') fail('FORMAT', '$.format')
  if (![1,2].includes(field(file, 'fileVersion'))) fail('VERSION', '$.fileVersion')
  structure(file, 'file',file.fileVersion)
  if (!file.title.trim() || file.tags.join(', ').length > 500 ||
      file.tags.some(tag => !tag.trim() || tag !== tag.trim() || tag.includes(',')) ||
      new Set(file.tags).size !== file.tags.length) fail('METADATA', '$')
  const manifest = new Map()
  file.assets.forEach(({id,mediaType}, i) => {
    if (manifest.has(id)) fail('ASSET_ID', '$.assets[' + i + '].id')
    manifest.set(id, mediaType)
  })
  if (file.content.kind === 'rich') semantics(file.content.document, '$.content.document', manifest)
  else if (manifest.size) fail('UNUSED_ASSET', '$.assets')
}

const defaults = new Map([
  ['align', 'start'], ['indent', 0], ['lineHeight', 'normal'], ['header', false],
  ['verticalAlign', 'top'], ['start', 1], ['border', 'none']
])

function ordered(value) {
  if (Array.isArray(value)) return value.map(ordered)
  if (!value || typeof value !== 'object') return value
  const out = {}
  for (const key of Object.keys(value).sort()) {
    if (defaults.get(key) === value[key]) continue
    out[key] = ordered(value[key])
    if (key === 'marks') out[key].sort((a,b) => a.type < b.type ? -1 : a.type > b.type ? 1 : 0)
  }
  return out
}

export function canonicalJSON(value) {
  if (field(value, 'format') === 'bm.file') validateFile(value)
  else validateDocument(value)
  return JSON.stringify(ordered(value))
}
