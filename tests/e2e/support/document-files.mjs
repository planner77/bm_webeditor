import { readFile } from 'node:fs/promises'

export async function readText(path) { return readFile(path, 'utf8') }
export async function readBytes(path) { return [...await readFile(path)] }
export function upload(name, mimeType, data) {
  return { name, mimeType, buffer: Buffer.from(data) }
}
