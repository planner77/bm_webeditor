import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { crc32, inflateSync } from 'node:zlib'
import { coordinateCells, sizes } from '../packages/fixtures/src/coordinate.mjs'

const data = new URL('../packages/fixtures/data/v1/', import.meta.url)
const read = name => readFileSync(new URL(name, data))
const json = name => JSON.parse(read(name))
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const canonical = value => {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']'
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}'
}

function dimensionRecord(rows, cols) {
  const hash = createHash('sha256')
  let count = 0
  let last
  for (const cell of coordinateCells(rows, cols)) {
    hash.update(canonical(cell) + '\n')
    count++
    last = cell
  }
  assert.equal(count, rows * cols)
  return { rows, cols, count, finalValue: last.value.value, hash: hash.digest('hex') }
}

const write = process.argv.includes('--write')
const cases = json('cases.json')
assert.equal(cases.length, 12)
const f10 = sizes.map(([rows, cols]) => dimensionRecord(rows, cols))
assert.deepEqual(sizes.map(([rows, cols]) => dimensionRecord(rows, cols)), f10)
const performanceOracle = json('F10/expected.json')
assert.deepEqual(f10.map(record => record.count), performanceOracle.positions)
assert.deepEqual(f10.map(record => record.finalValue), performanceOracle.finalValues)
const managedRoot = ['cases.json', 'excel.xlsx', 'criteria.json']
const rootFiles = Object.fromEntries(managedRoot.map(file => [file, digest(read(file))]))
const manifest = {
  schemaVersion: 1,
  fixtureVersion: 'v1',
  files: rootFiles,
  generated: f10,
  cases: cases.map((entry, index) => {
    assert.equal(entry.fixtureId, 'F' + String(index + 1).padStart(2, '0'))
    assert.equal(entry.caseId, entry.fixtureId + '-C01')
    const names = readdirSync(new URL(entry.fixtureId + '/', data)).sort()
    assert(names.includes('input.json') && names.includes('expected.json'))
    const files = Object.fromEntries(names.map(name => {
      assert(/^[a-z][a-z0-9.-]+$/.test(name))
      const path = entry.fixtureId + '/' + name
      return [path, digest(read(path))]
    }))
    if (index < 5) files['excel.xlsx'] = rootFiles['excel.xlsx']
    const generated = entry.fixtureId === 'F10' ? f10 : []
    return { ...entry, fixtureVersion: 'v1', hash: digest(canonical({ files, generated })), files }
  }),
}
const output = { ...manifest, canonicalHash: digest(canonical(manifest)) }
if (write) writeFileSync(new URL('manifest.json', data), JSON.stringify(output, null, 2) + '\n')
else assert.deepEqual(json('manifest.json'), output, 'Fixture version/hash drift')
const text = read('F05/input.tsv').toString('utf8')
assert(text.includes('"a\r\nb"\t"c\nd"\t"tab\t""quote"" &"') && text.endsWith('\r\n'))
assert(read('F05/input.html').toString('utf8').includes('tab\t&quot;quote&quot; &amp;'))
const image = read('F06/image.png')
assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], json('F06/expected.json').imageSize)
const pixels = []
let offset = 8
while (offset < image.length) {
  const length = image.readUInt32BE(offset)
  const tag = image.toString('ascii', offset + 4, offset + 8)
  const chunk = image.subarray(offset + 4, offset + 8 + length)
  assert.equal(crc32(chunk), image.readUInt32BE(offset + 8 + length), 'F06 PNG CRC')
  if (tag === 'IDAT') pixels.push(chunk.subarray(4))
  offset += 12 + length
}
assert.equal(inflateSync(Buffer.concat(pixels)).length, 16 * (1 + 16 * 3))
execFileSync('python3', [new URL('./fixture-workbook.py', import.meta.url).pathname], { stdio: 'inherit' })
console.log(`Fixtures: ${cases.length}/12, 4 generator sizes × 2 runs, hash ${output.canonicalHash}`)
