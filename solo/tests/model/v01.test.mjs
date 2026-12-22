import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import {canonicalJSON, validateDocument, validateFile, ModelError} from '../../document/model/index.mjs'

const fixture = name => JSON.parse(readFileSync(new URL(name + '.json', import.meta.url)))
const document = (...blocks) => ({format:'bm.document', schemaVersion:1, blocks})
const paragraph = content => ({id:'p',type:'paragraph',content})
const text = text => ({type:'text',text})
function rejects(input, code, path) {
  assert.throws(() => canonicalJSON(input), err =>
    err instanceof ModelError && err.code === code && (path ? err.path === path : err.path.startsWith('$')))
}
function roundTrip(input, expected) {
  const before = structuredClone(input)
  const json = canonicalJSON(input)
  assert.deepEqual(input, before)
  assert.deepEqual(JSON.parse(json), expected)
  assert.equal(canonicalJSON(JSON.parse(json)), json)
  return json
}
for (const name of ['adr','m2','r1']) {
  test(name + ' independent expected tree, two passes', () => {
    const input = fixture(name)
    if (name === 'r1') {
      input.content.document.blocks[0].content[0].marks.reverse()
      input.content.document.blocks[2].rows[0].cells[0].blocks[0].indent = 0
    }
    roundTrip(input, fixture(name))
  })
}

test('canonical order and defaults, literal text, stable IDs', () => {
  const input = document({...paragraph([{...text('가'),marks:[{type:'italic'},{type:'bold'}]}]),
    lineHeight:'normal',align:'start',indent:0})
  const expected = '{"blocks":[{"content":[{"marks":[{"type":"bold"},{"type":"italic"}],"text":"가","type":"text"}],"id":"p","type":"paragraph"}],"format":"bm.document","schemaVersion":1}'
  assert.equal(roundTrip(input, JSON.parse(expected)), expected)
  for (const source of ['', '끝', '끝\n', '\uFEFF\t가 a\u0301 🙂  \r\n\n']) {
    const f = fixture('m2')
    f.content.source = source
    assert.deepEqual(Buffer.from(JSON.parse(roundTrip(f, structuredClone(f))).content.source), Buffer.from(source))
  }
  roundTrip(document(paragraph([])),document(paragraph([])))
})

for (const [i, [name, path, value, code]] of fixture('invalid').entries()) {
  test('invalid ' + (i + 1) + ' ' + name + ' ' + path + ' rejected as ' + code, () => {
    const input = fixture(name)
    const fields = path.split('.')
    const last = fields.pop()
    fields.reduce((obj, key) => obj[key], input)[last] = value
    rejects(input, code)
  })
}

test('identity and grid coverage including indirect nesting', () => {
  function grid(change, code) {
    const input = fixture('adr')
    const [a,b] = input.blocks[2].rows
    change(a.cells[0], b.cells)
    rejects(input, code)
  }
  grid(c => c.id='b1', 'ID')
  grid(c => c.id='r2', 'ID')
  grid(c => c.colspan=1, 'HOLE')
  grid(c => c.colspan=3, 'SPAN')
  grid(c => c.rowspan=10000, 'SPAN')
  grid(c => c.rowspan=2, 'OVERLAP')
  grid((c,cells) => cells[1].col=0, 'OVERLAP')
  grid(c => c.blocks=[{type:'quote',id:'nest',blocks:[fixture('r1').content.document.blocks[2]]}], 'NESTED_TABLE')
  const input = fixture('adr')
  delete input.blocks[1].id
  rejects(input,'REQUIRED','$.blocks[1].id')
})

test('links disallow empty userinfo and preserve @ outside the authority', () => {
  const file = fixture('r1')
  const link = file.content.document.blocks[0].content[0].marks[3]
  for (const href of ['https://@example.org', 'http://:@example.org']) {
    link.href = href
    rejects(file, 'LINK')
  }
  link.href = 'https://example.org/a@b?q=@c#@d'
  roundTrip(file, structuredClone(file))
})

test('mark, link, list and asset semantics', () => {
  function rich(change, code) {
    const f = fixture('r1')
    const [heading,list] = f.content.document.blocks
    change(heading.content[0].marks, list, f)
    rejects(f, code)
  }
  rich(m => m[1]={type:'bold'}, 'MARK')
  for (const href of ['https://[', 'https:///bad','http://u:p@example.org']) rich(m => m[3].href=href, 'LINK')
  rich((m,l) => l.start=2, 'LIST')
  rich((m,l) => delete l.items[0].checked, 'LIST')
  rich((m,l) => l.kind='bullet', 'LIST')
  rich((m,l) => l.items[0].id='r1', 'ID')
  rich((m,l,f) => f.assets[0].mediaType='application/pdf', 'MEDIA')
  rich((m,l,f) => f.assets.pop(), 'ASSET')
  rich((m,l,f) => f.assets[1].id='a1', 'ASSET_ID')
  rich((m,l,f) => f.content.document.blocks[5].assetId='a1', 'UNUSED_ASSET')
  const f = fixture('m2')
  f.assets = fixture('r1').assets
  rejects(f,'UNUSED_ASSET')
  const list = {id:'l',type:'list',kind:'ordered',items:[{id:'i',blocks:[paragraph([])]}]}
  roundTrip(document({...list,start:1}),document(list))
})

test('metadata, Unicode, non-JSON objects, explicit entry points', () => {
  const f = fixture('m2')
  for (const tags of [['a','a'],['a,b'],[' x'],['a'.repeat(499),'b']]) rejects({...f,tags}, 'METADATA')
  rejects({...f,title:'  '},'METADATA')
  rejects({...f,title:'🙂'.repeat(91)},'LENGTH')
  rejects({...f,title:'\uD800'},'UNICODE')
  rejects({...f,title:'bad\0'},'UNICODE')
  assert.throws(() => validateFile(fixture('adr')), {code:'FORMAT'})
  assert.throws(() => validateDocument(f), {code:'FORMAT'})
  const input = document(paragraph([]))
  input.blocks[0].content = new Array(1)
  input.blocks[0].content[4294967295] = text('x')
  rejects(input,'JSON')
  rejects(document({get type(){ throw Error('getter called') }}),'VARIANT')
  const cycle = {type:'quote',id:'q',blocks:[]}
  cycle.blocks.push(cycle)
  rejects(document(cycle),'DEPTH')
})

test('depth 32, nodes 100000 and aggregate cells 50000', t => {
  let inner = paragraph([])
  const wrap = i => ({type:'quote',id:'q'+i,blocks:[inner]})
  for (let i=0;i<30;i++) inner=wrap(i)
  validateDocument(document(inner))
  rejects(document(wrap(30)), 'DEPTH')
  const runs = Array.from({length:99998}, () => ({type:'hardBreak'}))
  validateDocument(document(paragraph(runs)))
  validateFile({...fixture('m2'),content:{kind:'rich',document:document(paragraph(runs))}})
  runs.push({type:'hardBreak'})
  rejects(document(paragraph(runs)), 'NODES')
  function table(id, n) {
    const rows = Array.from({length:n}, (_, i) => ({id:id+i,cells:[]}))
    rows[0].cells.push({id:id+'c',col:0,rowspan:n,colspan:100,blocks:[{id:id+'b',type:'rule'}]})
    return {id,type:'table',columns:Array(100).fill(null),rows}
  }
  validateDocument(document(table('a',500)))
  rejects(document(table('a',501)), 'AREA')
  rejects(document(table('a',250), table('b',251)), 'AREA')
  t.diagnostic('process peak RSS KiB at boundary tests: '+process.resourceUsage().maxRSS)
})

test('UTF-16 body and compact UTF-8 byte limits', () => {
  const source = '한'.repeat(500000)
  const f = fixture('m2')
  f.content.source = source
  validateFile(f)
  f.content.source += 'x'
  rejects(f,'LENGTH')
  rejects(document(paragraph([text(source),text('x')])), 'TEXT')
  const runs = Array.from({length:1600}, () => ({...text('x'), marks:[{type:'link',href:'https://example.org/'}]}))
  const input = document(paragraph(runs))
  let remaining = 3200000 - Buffer.byteLength(JSON.stringify(input))
  for (const run of runs) {
    const count = Math.min(2000, remaining)
    run.marks[0].href += 'a'.repeat(count)
    remaining -= count
  }
  assert.equal(Buffer.byteLength(canonicalJSON(input)),3200000)
  runs[0].marks[0].href += 'a'
  rejects(input,'BYTES')
})

test('model imports only its local contract and JSON schema', () => {
  const dir = new URL('../../document/model/',import.meta.url)
  const imports = []
  for (const file of readdirSync(dir).sort()) {
    const src = readFileSync(new URL(file, dir),'utf8')
    assert.doesNotMatch(src, /\b(?:require|import)\s*\(|\bimport\s*['"]/)
    for (const match of src.matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)) imports.push(match[1])
  }
  assert.deepEqual(imports,['./structure.mjs','./structure.mjs','../schema/bm-v1.schema.json','../schema/bm-v2.schema.json'])
})

test('I68-V01 closed v2, pairs, mutually exclusive marks and combined budgets',()=>{
  const source=fixture('notes'),doc=source.content.document
  roundTrip(source,source)
  for(const edit of [
    ([p])=>p.content[1].marks.push({type:'subscript'}),
    ([p])=>p.content[2].number=1,
    ([p])=>p.content[2].noteId='missing',
    ([p])=>p.content.push(p.content[2]),
    ([,n])=>n.definitions.pop(),
    ([,n])=>n.definitions[1].noteId=n.definitions[0].noteId,
    ([,n])=>n.definitions[0].id='p',
    ([,n])=>n.definitions[0].content[0].text='x'.repeat(500000),
    ([p,n])=>n.definitions[0].content=[p.content[2]],
    ([,n])=>n.definitions[0].content[0].marks=[{type:'link',href:'https://example.org'}],
    blocks=>blocks.reverse()
  ]){
    const copy=structuredClone(doc)
    edit(copy.blocks)
    assert.throws(()=>validateDocument(copy),ModelError)
  }
  const [p,n]=doc.blocks
  for(let i=2;i<=1000;i++){
    p.content.push({type:'noteRef',noteId:'n'+i})
    n.definitions.push({id:'d'+i,noteId:'n'+i,content:[]})
    if(i===999)validateDocument(doc)
  }
  rejects(doc,'COUNT')
})
