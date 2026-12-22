import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {canonicalJSON} from '../../document/model/index.mjs'
import {codec, exportFile, readMarkdown, reviewMarkdownCopy} from '../../document/markdown/index.mjs'

const load = path => JSON.parse(readFileSync(new URL(path, import.meta.url)))
const rich = () => load('../model/r1.json')
const m2 = load('../model/m2.json')
const originals = load('./originals.json')
const read = s => readMarkdown(Buffer.from(s))
const text = (text, ...marks) => marks.length ? {type:'text', text, marks} : {type:'text', text}
const paragraph = (...content) => ({type:'paragraph', content})
const body = file => file.content.document.blocks
const download = plan => plan.exportCopy({confirm:true})
const withoutIDs = blocks => JSON.parse(JSON.stringify(blocks, (k,v) => k === 'id' ? undefined : v))

function fallback(source, expected) {
  const input = Buffer.from(source)
  const r = readMarkdown(input)
  assert.equal(r.kind, 'markdown')
  assert.equal(r.document, undefined)
  assert.deepEqual(Buffer.from(r.original()), input)
  assert.deepEqual(r.warnings.map(({code,line,column}) => [code,line,column]), expected)
}

test('report each unsafe link even in mixed unsupported input', () => {
  fallback('<i>hello</i>\n\n[unsafe](javascript:alert(1))',
    [['HTML',1,1],['HTML',1,9],['LINK',3,1]])
  fallback('a\n[bad](javascript:first)\n[bad2](javascript:second)', [['LINK',2,1],['LINK',3,1]])
})

test('new GFM autolinks cannot turn plain text into an active destination', () => {
  const file = rich()
  body(file)[0].content = [text('https://example.org/')]
  const plan = reviewMarkdownCopy(file)
  assert.ok(plan.losses.some(l => l.code === 'LINK_CHANGE'))
  assert.equal(plan.available, false)
  assert.throws(() => download(plan))
})

test('cell and terminal heading breaks have specific paths', () => {
  const file = rich()
  body(file)[2].rows[0].cells[0].blocks[0].content.push({type:'hardBreak'}, text('b'))
  const plan = reviewMarkdownCopy(file)
  assert.deepEqual(plan.losses.filter(l => l.code === 'BREAK').map(l => l.path), [
    '$.content.document.blocks[0].content[1]',
    '$.content.document.blocks[2].rows[0].cells[0].blocks[0].content[1]'
  ])
})

test('cancel or consume a review only once, with explicit consent', () => {
  const file = rich()
  const plan = reviewMarkdownCopy(file)
  assert.equal(plan.available, true)
  for (const confirm of [false, undefined, 1, 'yes']) assert.throws(() => plan.exportCopy({confirm}))
  assert.throws(() => plan.losses.pop())
  plan.cancel()
  assert.equal(plan.available, false)
  assert.throws(() => download(plan))
  const next = reviewMarkdownCopy(file)
  download(next)
  assert.equal(next.available, false)
  assert.throws(() => download(next))
})

test('parser and writer versions match declared and locked direct dependencies', () => {
  const pkg = load('../../package.json')
  const lock = load('../../package-lock.json')
  for (const name of ['unified','remark-parse','remark-stringify','remark-gfm']) {
    assert.equal(codec[name], pkg.dependencies[name])
    assert.equal(codec[name], lock.packages['node_modules/'+name].version)
  }
})

test('M1 and M2 original bytes survive caller mutation, BOM and newline normalization', () => {
  for (const source of [...originals, m2.content.source]) {
    const input = Buffer.from(source)
    const r = readMarkdown(input)
    assert.equal(r.codec, codec)
    input.fill(0)
    r.original().fill(0)
    assert.deepEqual(Buffer.from(r.original()), Buffer.from(source))
  }
  assert.deepEqual(withoutIDs(read('').document.blocks), [paragraph()])
})

test('M2 supported subset matches a hand-authored tree and reimports a separate copy', () => {
  const source = m2.content.source.split('\n\n본문')[0]
  const expected = [
    ...[[1,'같은 제목'],[2,'같은 제목'],[4,'같은 제목'],[3,'3'],[5,'5'],[6,'6'],[1,'Setext']]
      .map(([level,s]) => ({type:'heading', level, content:[text(s)]})),
    {type:'codeBlock', language:'text', text:'# 코드'},
    {type:'list', kind:'task', items:[{checked:true, blocks:[
      paragraph(text('작업')), {type:'list', kind:'bullet', items:[{blocks:[paragraph(text('목록'))]}]}
    ]}]},
    {type:'quote', blocks:[paragraph(text('링크', {type:'link', href:'https://example.org'}))]}
  ]
  const {document, warnings} = read(source)
  assert.deepEqual(warnings, [])
  assert.deepEqual(withoutIDs(document.blocks), expected)
  const review = reviewMarkdownCopy({...m2, content:{kind:'rich', document}})
  assert.deepEqual(review.losses.map(x => x.code), ['TITLE','IDS','TAGS'])
  assert.deepEqual(withoutIDs(readMarkdown(download(review).bytes).document.blocks), expected)
})

test('marks, hard break, ordered start, code, rule and aligned GFM table', () => {
  const r = read('**b** *i* ~~s~~ `c`  \nx\n\n3. 셋\n\n---\n\n|a|b|\n|:-:|--:|\n|1|2|')
  assert.deepEqual(r.warnings, [])
  const expectedTable = {
    type:'table', columns:[null,null],
    rows:[['a','b'],['1','2']].map((row,i) => ({cells:row.map((value,col) => ({
      col, align:col ? 'end' : 'center', rowspan:1, colspan:1, ...(i ? {} : {header:true}),
      blocks:[paragraph(text(value))]
    }))}))
  }
  assert.deepEqual(withoutIDs(r.document.blocks), [
    paragraph(text('b',{type:'bold'}),text(' '),text('i',{type:'italic'}),text(' '),
      text('s',{type:'strike'}),text(' '),text('c',{type:'inlineCode'}),{type:'hardBreak'},text('x')),
    {type:'list', kind:'ordered', start:3, items:[{blocks:[paragraph(text('셋'))]}]},
    {type:'rule'}, expectedTable
  ])
})

test('M2 rejects the entire document with all footnote and HTML locations', () => {
  fallback(m2.content.source, [['FOOTNOTE',16,3],['FOOTNOTE',17,1],['HTML',18,1]])
  fallback(originals[5], [['REFERENCE',1,1],['REFERENCE',3,1]])
  fallback(originals[6], [['HTML',1,1]])
})

for (const [code,source] of [
  ['RAGGED_TABLE','|a|b|\n|--|--|\n|x|'], ['COUNT','> '], ['LINK_TITLE','[x](https://example.org "t")'],
  ['EXTERNAL_IMAGE','![x](https://example.org/a)'], ['LINK','[x](file:///bad)'],
  ['LOOSE_LIST','- a\n\n- b'],
  ['TASK_MIX','- [ ] a\n- b'], ['CODE_META','~~~js meta\nx\n~~~'],
  ['NUL','\0'], ['UTF8',Buffer.from([0xff])], ['TEXT','a'.repeat(500001)],
  ['BYTES',Buffer.alloc(3200001)]
]) test('source retained on '+code, () => fallback(source, [[code,1,1]]))

test('R1 warns for every unsupported property and preserves the saved version', () => {
  const saved = {rev:7,file:rich()}
  const before = structuredClone(saved)
  const plan = reviewMarkdownCopy(saved.file)
  const details = plan.losses.map(l => l.code+' '+l.path.replace('$.content.document.blocks',''))
  const expected = [
    ...['align','indent','lineHeight'].map(k => 'STYLE [0].'+k),
    ...['font','size','color','background'].map(k => 'STYLE [0].content[0].marks[5].'+k),
    'UNDERLINE [0].content[0].marks[6]', 'BREAK [0].content[1]',
    'TASK_LABEL [1].items[0]', 'WIDTH [2].columns[1]', 'HEIGHT [2].rows[0].height', 'MERGE [2].rows[0].cells[0]',
    ...['verticalAlign','fill','border'].map(k => 'STYLE [2].rows[0].cells[0].'+k),
    'IMAGE [4].assetId','STYLE [4].width','STYLE [4].height','CAPTION [4].caption',
    'ATTACHMENT [5].assetId','TABLE_REF [6]', 'TITLE $.title','IDS $.content.document',
    'TAGS $.tags','MANIFEST $.assets'
  ]
  assert.deepEqual(details.filter(x => !x.startsWith('ROUND_TRIP ')).sort(), expected.sort())
  const copy = download(plan)
  assert.equal(copy.extension, '.md')
  const value = new TextDecoder().decode(copy.bytes)
  assert.match(value,/설비 — 도면/)
  assert.match(value,/설명서/)
  assert.match(value,/=1\+1/)
  assert.doesNotMatch(value,/ss1|a1|a2|<img|<!--/)
  const imported = readMarkdown(copy.bytes)
  assert.equal(imported.kind, 'rich')
  assert.notDeepEqual(imported.document, saved.file.content.document)
  reviewMarkdownCopy(saved.file).cancel()
  assert.deepEqual(saved, before)
})

test('bm.file is a separate validated single-version file and preserves all R1 assets and M2 bytes', () => {
  for (const file of [rich(), m2]) {
    const result = exportFile(file)
    assert.equal(result.extension, '.bmdoc.json')
    assert.equal(result.type, 'application/json')
    const restored = JSON.parse(new TextDecoder().decode(result.bytes))
    assert.deepEqual(restored, file)
    assert.equal(canonicalJSON(restored), canonicalJSON(file))
  }
  const invalid = rich()
  invalid.assets.pop()
  assert.throws(() => exportFile(invalid), {code:'ASSET'})
  assert.throws(() => reviewMarkdownCopy(invalid), {code:'ASSET'})
  assert.throws(() => reviewMarkdownCopy(m2), TypeError)
})

test('a reviewed snapshot cannot be replaced by a later edit', () => {
  const file = rich()
  const plan = reviewMarkdownCopy(file)
  body(file)[4].alt = 'after review'
  const output = new TextDecoder().decode(download(plan).bytes)
  assert.ok(output.includes('설비') && !output.includes('after review'))
})

test('oversized derivative is refused while the preservation file stays available', () => {
  const file = {...m2,content:{kind:'rich',document:{
    format:'bm.document', schemaVersion:1, blocks:[{id:'p',...paragraph(text('x'.repeat(500000)))}]
  }}}
  const plan = reviewMarkdownCopy(file)
  assert.ok(plan.losses.some(l => l.code === 'TEXT'))
  assert.throws(() => download(plan))
  assert.ok(exportFile(file).bytes.length > 500000)
})

test('task starting with a quote keeps its checked state on reimport', () => {
  for (const checked of [false,true]) {
    const file = rich()
    body(file)[1].items[0].checked = checked
    const plan = reviewMarkdownCopy(file)
    const item = readMarkdown(download(plan).bytes).document.blocks[1].items[0]
    assert.equal(item.checked, checked)
    assert.equal(item.blocks[1].type, 'quote')
    assert.ok(plan.losses.some(l => l.code === 'TASK_LABEL'))
  }
})

test('nested and invalid list structures retain the original with a location', () => {
  fallback('> '.repeat(36)+'x', [['DEPTH',1,65]])
  fallback('first\n\n0. zero', [['RANGE',3,1]])
  fallback('[label](https://@example.org)', [['LINK',1,1]])
})

test('future files and malformed merges cannot produce a markdown copy', () => {
  const file = rich()
  file.fileVersion++
  assert.throws(() => reviewMarkdownCopy(file), {code:'VERSION'})
  const bad = rich()
  body(bad)[2].rows[0].cells[0].colspan = 1
  assert.throws(() => reviewMarkdownCopy(bad), {code:'HOLE'})
})

test('column alignment, header rows and complex cell degradation are explicit', () => {
  const file = {...m2, content:{kind:'rich',document:load('../model/adr.json')}}
  const cell = body(file)[2].rows[1].cells[0]
  cell.header = true
  cell.align = 'center'
  cell.blocks = [{type:'quote',id:'q',blocks:[{type:'paragraph',id:'p',content:[text('내용')]}]}]
  const review = reviewMarkdownCopy(file)
  for (const code of ['HEADER','CELL_ALIGN','CELL_BLOCKS']) {
    assert.ok(review.losses.some(item => item.code === code && item.path.includes('rows[1].cells[0]')))
  }
  assert.match(new TextDecoder().decode(download(review).bytes), /내용/)
})

test('I68-V04 v2 file preserves marks and notes, refuses lossy Markdown copy',()=>{
  const file=load('../model/notes.json')
  const plan=reviewMarkdownCopy(file)
  assert.equal(plan.available,false)
  assert.equal(plan.losses[0].code,'RICH_V2')
  plan.cancel()
  assert.throws(()=>download(plan))
  assert.deepEqual(JSON.parse(new TextDecoder().decode(exportFile(file).bytes)),file)
  const bytes=Buffer.from('\uFEFF본문[^1]\r\n\r\n[^1]: 원문\r\n')
  const result=readMarkdown(bytes)
  assert.ok(result.warnings.some(w=>w.code==='FOOTNOTE'))
  assert.deepEqual(Buffer.from(result.original()),bytes)
})
