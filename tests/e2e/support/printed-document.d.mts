export function inspectPrintedDocument(path: string): {
  pages: { width: number; height: number; words: { value: string; left: number; right: number; top: number; bottom: number }[] }[]
  text: string
  fonts: string[]
  images: number
  sha256: string
}
export function renderPrintedPage(path: string, page: number, prefix: string): string
