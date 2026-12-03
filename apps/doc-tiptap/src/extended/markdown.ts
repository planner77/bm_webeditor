import { MarkdownManager } from '@tiptap/markdown'
import type { Editor } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import { blockHtml, parseHtml } from '../export/html'
import type { ConversionLoss, MarkdownFormat } from '../export/document-formats'

const options = { gfm: true, async: false } as const

export function markdownFormat(editor: Editor): MarkdownFormat {
  const manager = new MarkdownManager({ extensions: editor.extensionManager.extensions, markedOptions: options })
  const parse = (raw: string) => {
    // Marked only produces a string. All elements, URLs and attributes pass the inert HTML gate before schema parsing.
    return parseHtml(manager.instance.parse(raw, options), editor.schema)
  }
  return {
    parse,
    serialize(content) {
      const blocks: string[] = []
      const losses: ConversionLoss[] = []
      content.forEach((node, _, index) => {
        const path = 'doc/' + node.type.name + '[' + index + ']'
        const markdown = manager.serialize(editor.schema.topNodeType.create(null, node).toJSON())
        try {
          const parsed = parse(markdown)
          if (parsed.childCount === 1 && node.eq(parsed.firstChild!)) {
            blocks.push(markdown)
            return
          }
        } catch {
          // Fall back to schema-generated HTML when a Markdown representation fails the import policy.
        }
        blocks.push(blockHtml(node))
        losses.push({ path, code: 'HTML_FALLBACK' })
      })
      return { raw: blocks.join('\n\n') + '\n', losses }
    },
  }
}
