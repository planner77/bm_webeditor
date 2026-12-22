import {unified} from 'unified'
import parse from 'remark-parse'
import stringify from 'remark-stringify'
import gfm from 'remark-gfm'
import {canonicalJSON, limits, validateFile} from '../model/index.mjs'
import {fromMdast, warning} from './from-mdast.mjs'
import {meaning, toMdast} from './to-mdast.mjs'

export const codec = Object.freeze({
  version:1, unified:'11.0.5', 'remark-parse':'11.0.0', 'remark-gfm':'4.0.1', 'remark-stringify':'11.0.0'
})
const markdown = unified().use(parse).use(gfm, {tablePipeAlign:false})
  .use(stringify, {bullet:'-', fences:true, listItemIndent:'one'}).freeze()
const encoder = new TextEncoder()

function convert(source) {
  if (source.length > limits.text) return {warnings:[warning(null, 'TEXT')]}
  if (source.includes('\0')) return {warnings:[warning(null, 'NUL')]}
  return fromMdast(markdown.parse(source))
}

// The bytes are never reconstructed from a textarea, a preview, or the parsed tree.
export function readMarkdown(input) {
  if (!(input instanceof Uint8Array)) throw new TypeError('Expected UTF-8 bytes')
  const bytes = new Uint8Array(input)
  const base = {codec, original:() => bytes.slice()}
  const fallback = warnings => ({...base, kind:'markdown', warnings})
  if (bytes.length > limits.bytes) return fallback([warning(null, 'BYTES')])
  let source
  try {
    source = new TextDecoder('utf-8', {fatal:true, ignoreBOM:true}).decode(bytes)
  } catch {
    return fallback([warning(null, 'UTF8')])
  }
  try {
    const result = convert(source)
    if (result.warnings.length) return fallback(result.warnings)
    const {tree, losses} = toMdast(result.document)
    const again = convert(markdown.stringify(tree))
    if (losses.length || !again.document || meaning(again.document) !== meaning(result.document))
      return fallback([warning(null, 'ROUND_TRIP')])
    return {...base, kind:'rich', ...result}
  } catch {
    return fallback([warning(null, 'CONVERSION')])
  }
}

// The caller supplies one saved bm.file. No revision, destination or write callback is accepted.
export function exportFile(file) {
  validateFile(file)
  return {extension:'.bmdoc.json', type:'application/json', bytes:encoder.encode(canonicalJSON(file))}
}

// Escaped URLs may still be autolinked by the GFM parser. A copy must not
// introduce links or change the destination of a label.
function links(tree) {
  const result = []
  function walk(n) {
    const label = n.value ?? (n.children ?? []).map(walk).join('')
    if (n.type === 'link') result.push([n.url, label])
    return label
  }
  walk(tree)
  return JSON.stringify(result)
}

export function reviewMarkdownCopy(file) {
  validateFile(file)
  if (file.content.kind !== 'rich') throw new TypeError('Expected rich content')
  const snapshot = JSON.parse(canonicalJSON(file))
  const document = snapshot.content.document
  if(document.schemaVersion===2)return Object.freeze({
    codec,available:false,losses:[{code:'RICH_V2',path:'$.content.document'}],
    cancel(){},exportCopy(){throw Error('Copy unavailable or unconfirmed')}
  })
  const {tree, losses} = toMdast(document)
  losses.push({code:'TITLE', path:'$.title'}, {code:'IDS', path:'$.content.document'})
  if (snapshot.tags.length) losses.push({code:'TAGS', path:'$.tags'})
  if (snapshot.assets.length) losses.push({code:'MANIFEST', path:'$.assets'})

  // Preflight the exact prospective copy. Never return bytes on a failed reparse.
  let draft
  try {
    const candidate = markdown.stringify(tree)
    if (candidate.length > limits.text) {
      losses.push({code:'TEXT', path:'$.content.document'})
    } else {
      const parsed = markdown.parse(candidate)
      const check = fromMdast(parsed)
      if (links(tree) !== links(parsed)) {
        losses.push({code:'LINK_CHANGE', path:'$.content.document.blocks'})
      } else if (check.document) {
        const after = check.document.blocks
        for (const [i, block] of document.blocks.entries()) {
          if (meaning(block) !== meaning(after[i])) losses.push({code:'ROUND_TRIP', path:'$.content.document.blocks['+i+']'})
        }
        if (after.length !== document.blocks.length) losses.push({code:'BLOCK_COUNT', path:'$.content.document.blocks'})
        draft = candidate
      } else {
        for (const item of check.warnings) losses.push({...item, path:'$.content.document.blocks'})
      }
    }
  } catch {
    losses.push({code:'CONVERSION', path:'$.content.document.blocks'})
  }
  return Object.freeze({
    codec, losses:Object.freeze(losses.map(Object.freeze)),
    get available() { return draft !== undefined },
    cancel() { draft = undefined },
    exportCopy({confirm} = {}) {
      if (confirm !== true || draft === undefined) throw Error('Copy unavailable or unconfirmed')
      const bytes = encoder.encode(draft)
      draft = undefined
      return {extension:'.md', type:'text/markdown', bytes}
    }
  })
}

// Read-only projection. Preserve heading order and table boundaries, drop link
// destinations and raw HTML. Unsupported Markdown never needs a rich round trip.
export function markdownBlocks(source){
  const blocks=[]
  const bom=Number(source.charCodeAt(0)===0xfeff)
  function text(n){
    if(['html','definition','image','imageReference'].includes(n.type))return ''
    if(n.type==='break')return '\n'
    return n.value??n.children?.map(text).join(n.type==='table'?'\n':n.type==='tableRow'?'\t':'')??''
  }
  function visit(n){
    if(['paragraph','heading','table','code'].includes(n.type)){
      blocks.push({type:n.type,text:text(n),level:n.depth,start:n.position.start.offset+bom,end:n.position.end.offset+bom})
    }else n.children?.forEach(visit)
  }
  visit(markdown.parse(source))
  return blocks
}
