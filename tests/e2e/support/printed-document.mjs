import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const run = (tool, ...args) => execFileSync(tool, args, { encoding: 'utf8', maxBuffer: 12 * 1024 * 1024 })
const number = '[0-9.]+'

export function inspectPrintedDocument(path) {
  const pdf = readFileSync(path)
  if (!pdf.subarray(0, 5).equals(Buffer.from('%PDF-'))) throw new Error('Missing PDF signature')
  const boxes = run('pdftotext', '-enc', 'UTF-8', '-bbox', path, '-')
  const pages = [...boxes.matchAll(new RegExp('<page width="(' + number + ')" height="(' + number + ')">([^]*?)</page>', 'g'))]
    .map(([, width, height, text]) => ({
      width: Number(width), height: Number(height),
      words: [...text.matchAll(/<word xMin="([0-9.]+)" yMin="([0-9.]+)" xMax="([0-9.]+)" yMax="([0-9.]+)">([^]*?)<\/word>/g)]
        .map(([, left, top, right, bottom, value]) => ({
          left: Number(left), top: Number(top), right: Number(right), bottom: Number(bottom), value,
        })),
    }))
  const text = run('pdftotext', '-enc', 'UTF-8', '-layout', path, '-').trimEnd()
  const fonts = run('pdffonts', path).split('\n').slice(2).filter(Boolean)
  const images = run('pdfimages', '-list', path).split('\n').slice(2).filter(Boolean)
  return { pages, text, fonts, images: images.length, sha256: createHash('sha256').update(pdf).digest('hex') }
}

export function renderPrintedPage(path, page, prefix) {
  run('pdftoppm', '-f', String(page), '-l', String(page), '-r', '96', '-png', '-singlefile', path, prefix)
  return prefix + '.png'
}
