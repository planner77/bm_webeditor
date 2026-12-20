import {canonicalJSON, limits, ModelError, validateDocument} from '../model/index.mjs'

const unsupported = new Map([
  ['html', 'HTML'], ['footnoteReference', 'FOOTNOTE'], ['footnoteDefinition', 'FOOTNOTE'],
  ['linkReference', 'REFERENCE'], ['imageReference', 'REFERENCE'], ['definition', 'REFERENCE'],
  ['image', 'EXTERNAL_IMAGE']
])
const marks = {strong:'bold', emphasis:'italic', delete:'strike'}
const alignments = {left:'start', right:'end', center:'center'}

export function warning(node, code) {
  const {line, column} = node?.position?.start ?? {line:1, column:1}
  return {code, line, column}
}

// Use the v1 link policy even when other nodes already require source retention.
function validLink(href) {
  try {
    validateDocument({format:'bm.document', schemaVersion:1, blocks:[
      {type:'paragraph', id:'p', content:[{type:'text', text:'x', marks:[{type:'link', href}]}]}
    ]})
    return true
  } catch (error) {
    if (!(error instanceof ModelError)) throw error
    return false
  }
}

// Collect every unsupported occurrence, including inside a rejected container.
// Never hand a partial document to the caller.
export function fromMdast(root) {
  const warnings = []
  let serial = 0
  const id = () => 'm' + ++serial
  function inspect(node, depth) {
    if (depth > limits.depth) {
      warnings.push(warning(node, 'DEPTH'))
      return
    }
    let code = unsupported.get(node.type)
    switch (node.type) {
      case 'link':
        if (!validLink(node.url)) warnings.push(warning(node, 'LINK'))
        if (node.title != null) code = 'LINK_TITLE'
        else if (!node.children.length) code = 'EMPTY_LINK'
        break
      case 'code':
        if (node.meta) code = 'CODE_META'
        break
      case 'list': {
        const tasks = node.children.filter(item => item.checked != null).length
        if (tasks && (node.ordered || tasks !== node.children.length)) code = 'TASK_MIX'
        if (node.spread || node.children.some(item => item.spread))
          warnings.push(warning(node, 'LOOSE_LIST'))
        break
      }
      case 'table':
        if (node.children.some(row => row.children.length !== node.align.length)) code = 'RAGGED_TABLE'
        break
      case 'root': case 'paragraph': case 'heading': case 'text': case 'inlineCode':
      case 'break': case 'emphasis': case 'strong': case 'delete': case 'blockquote':
      case 'listItem': case 'thematicBreak': case 'tableRow': case 'tableCell': break
      default: code ??= 'UNSUPPORTED'
    }
    if (code) warnings.push(warning(node, code))
    for (const child of node.children ?? []) inspect(child, depth+1)
  }
  inspect(root, 0)
  if (warnings.length) return {warnings}

  function inline(nodes, active = []) {
    return nodes.flatMap(n => {
      if (n.type === 'break') {
        if (active.length) warnings.push(warning(n, 'MARKED_BREAK'))
        return [{type:'hardBreak'}]
      }
      if (n.type === 'text' || n.type === 'inlineCode') {
        const run = {type:'text', text:n.value}
        if (n.type === 'inlineCode') run.marks = [...active, {type:'inlineCode'}]
        else if (active.length) run.marks = active
        return [run]
      }
      const mark = n.type === 'link' ? {type:'link', href:n.url} : {type:marks[n.type]}
      return inline(n.children, [...active, mark])
    })
  }
  const paragraph = n => ({type:'paragraph', id:id(), content:inline(n.children)})
  function block(n) {
    switch (n.type) {
      case 'paragraph': return paragraph(n)
      case 'heading': return {type:'heading', id:id(), level:n.depth, content:inline(n.children)}
      case 'code': return {type:'codeBlock', id:id(), language:n.lang ?? 'text', text:n.value}
      case 'thematicBreak': return {type:'rule', id:id()}
      case 'blockquote': return {type:'quote', id:id(), blocks:n.children.map(block)}
      case 'list': {
        const kind = n.ordered ? 'ordered' : n.children[0].checked != null ? 'task' : 'bullet'
        const list = {type:'list', id:id(), kind, items:n.children.map(item => {
          const out = {id:id(), blocks:item.children.map(block)}
          if (kind === 'task') out.checked = item.checked
          return out
        })}
        if (n.ordered) list.start = n.start
        return list
      }
      case 'table': return {
        type:'table', id:id(), columns:n.align.map(() => null),
        rows:n.children.map((row, r) => ({
          id:id(), cells:row.children.map((cell, col) => ({
            id:id(), col, colspan:1, rowspan:1, header:r === 0,
            align:alignments[n.align[col]] ?? 'start', blocks:[paragraph(cell)]
          }))
        }))
      }
      default: throw Error('Unexpected block')
    }
  }
  const blocks = root.children.map(block)
  if (warnings.length) return {warnings}
  if (!blocks.length) blocks.push(paragraph(root))
  try {
    const json = canonicalJSON({format:'bm.document', schemaVersion:1, blocks})
    return {document:JSON.parse(json), warnings}
  } catch (error) {
    if (!(error instanceof ModelError)) throw error
    const index = /^\$\.blocks\[(\d+)\]/.exec(error.path)?.[1]
    return {warnings:[{...warning(root.children[index], error.code), path:error.path}]}
  }
}
