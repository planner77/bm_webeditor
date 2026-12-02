import { readFileSync } from 'node:fs'

export const f05Html = readFileSync(new URL('../../../packages/fixtures/data/v1/F05/input.html', import.meta.url), 'utf8')
export const f05Tsv = readFileSync(new URL('../../../packages/fixtures/data/v1/F05/input.tsv', import.meta.url), 'utf8')
