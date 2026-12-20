const wrappers = {bold:'strong', italic:'emphasis', strike:'delete', link:'link'}
const text = value => ({type:'text', value})
const paragraph = value => ({type:'paragraph', children:[text(value)]})

// Markdown has no block IDs or service metadata. Compare content separately.
export function meaning(document) {
  return JSON.stringify(document, (key, value) => key === 'id' ? undefined : value)
}

export function toMdast(document) {
  const losses = []
  function lose(code, path) { losses.push({code, path}) }
  function styles(node, path, fields) {
    for (const field of fields) if (Object.hasOwn(node, field)) lose('STYLE', path+'.'+field)
  }

  function inline(runs, path, singleLine) {
    const children = []
    const stack = []
    for (const [i, run] of runs.entries()) {
      const at = path+'.content['+i+']'
      if (run.type === 'hardBreak') {
        if (singleLine || i === runs.length-1) lose('BREAK', at)
        children.push({type:'break'})
        stack.length = 0
        continue
      }
      const keep = []
      let code = false
      for (const [j, mark] of (run.marks ?? []).entries()) {
        const p = at+'.marks['+j+']'
        if (mark.type === 'textStyle') styles(mark, p, ['font','size','color','background'])
        else if (mark.type === 'underline') lose('UNDERLINE', p)
        else if (mark.type === 'inlineCode') code = true
        else keep.push(mark)
      }
      // Adjacent text can share an outer link/emphasis even if inner marks differ.
      keep.sort((a,b) => Number(b.type === 'link') - Number(a.type === 'link'))
      let parent = children
      for (const [j, mark] of keep.entries()) {
        const type = wrappers[mark.type]
        if (!type) throw Error('Unexpected mark')
        if (stack[j]?.type !== type || stack[j].url !== mark.href) {
          stack.length = j
          const node = {type, children:[]}
          if (type === 'link') node.url = mark.href
          parent.push(node)
          stack.push(node)
        }
        parent = stack[j].children
      }
      stack.length = keep.length
      parent.push(code ? {type:'inlineCode', value:run.text} : text(run.text))
    }
    return children
  }

  function table(node, path) {
    const align = node.columns.map((width, col) => {
      if (width != null) lose('WIDTH', path+'.columns['+col+']')
      return null
    })
    const rows = node.rows.map((row, r) => {
      const p = path+'.rows['+r+']'
      if (row.height) lose('HEIGHT', p+'.height')
      const cells = node.columns.map(() => ({type:'tableCell', children:[]}))
      for (const [i, cell] of row.cells.entries()) {
        const at = p+'.cells['+i+']'
        if (cell.rowspan > 1 || cell.colspan > 1) lose('MERGE', at)
        if (Boolean(cell.header) !== (r === 0)) lose('HEADER', at)
        styles(cell, at, ['verticalAlign','fill','border'])
        const a = {center:'center', end:'right'}[cell.align] ?? null
        if (r === 0) align[cell.col] = a
        if (cell.align === 'justify' || align[cell.col] !== a) lose('CELL_ALIGN', at+'.align')
        const children = blocks(cell.blocks, at+'.blocks', true)
        if (children.length === 1 && children[0].type === 'paragraph') {
          cells[cell.col].children = children[0].children
        } else {
          lose('CELL_BLOCKS', at+'.blocks')
          cells[cell.col].children = [text(children.map(plain).join(' '))]
        }
      }
      return {type:'tableRow', children:cells}
    })
    return {type:'table', align, children:rows}
  }
  function plain(node) {
    if (node.type === 'break') return ' '
    return node.value ?? node.children.map(plain).join(node.type === 'paragraph' ? '' : ' ')
  }
  function blocks(nodes, base, inCell = false) {
    return nodes.map((node, i) => {
      const path = base+'['+i+']'
      styles(node, path, ['align','indent','lineHeight'])
      switch (node.type) {
        case 'paragraph': return {type:'paragraph', children:inline(node.content, path, inCell)}
        case 'heading': return {type:'heading', depth:node.level, children:inline(node.content, path, true)}
        case 'rule': return {type:'thematicBreak'}
        case 'codeBlock': return {type:'code', lang:node.language, value:node.text}
        case 'quote': return {type:'blockquote', children:blocks(node.blocks, path+'.blocks', inCell)}
        case 'list': return {
          type:'list', ordered:node.kind === 'ordered', start:node.start ?? 1, spread:false,
          children:node.items.map((item, j) => {
            const at = path+'.items['+j+']'
            const children = blocks(item.blocks, at+'.blocks', inCell)
            // GFM needs a nonempty leading paragraph to encode a checkbox.
            if (node.kind === 'task' && (children[0].type !== 'paragraph' || !plain(children[0]).trim())) {
              lose('TASK_LABEL', at)
              children.unshift(paragraph('작업'))
            }
            return {type:'listItem', checked:item.checked ?? null, spread:false, children}
          })
        }
        case 'table': return table(node, path)
        case 'image': case 'attachment': {
          lose(node.type === 'image' ? 'IMAGE' : 'ATTACHMENT', path+'.assetId')
          styles(node, path, ['width','height'])
          if (node.caption != null) lose('CAPTION', path+'.caption')
          return paragraph([node.alt || (node.type === 'image' ? '이미지' : '첨부 파일'), node.caption]
            .filter(Boolean).join(' — '))
        }
        case 'tableRef':
          lose('TABLE_REF', path)
          return paragraph('외부 표 (서식 보존 문서 참조)')
        default: throw Error('Unexpected block')
      }
    })
  }
  return {tree:{type:'root', children:blocks(document.blocks, '$.content.document.blocks')}, losses}
}
