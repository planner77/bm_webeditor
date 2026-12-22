import {createAdapter} from '../../editor/adapter.mjs'
import {canonicalJSON,validateDocument} from '../../document/model/index.mjs'
import {plain} from '../../document/views/index.mjs'
import {render} from '../../editor/adapter.mjs'
import r1 from '../model/r1.json'
import adr from '../model/adr.json'
function check(ok,label){if(!ok)throw Error(label)}
function fake(){
  let value,locked
  const listeners=new Set()
  return {
    load(content){validateDocument(content.document);value=structuredClone(content)},
    snapshot:()=>structuredClone(value),
    capabilities:['append'],
    command(name,text){
      if(locked||name!=='append')return false
      value.document.blocks.push({type:'paragraph',id:'extra',content:[{type:'text',text}]})
      for(const f of listeners)f()
      return true
    },
    subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)},
    setReadOnly(flag){locked=flag},
    destroy(){listeners.clear();locked=true}
  }
}
export function contract(){
  const root=document.body.appendChild(document.createElement('div'))
  for(const create of [fake,createAdapter]){
    const a=create(root)
    for(const content of [r1.content,{kind:'rich',document:adr}]){
      a.load(content)
      check(canonicalJSON(a.snapshot().document)===canonicalJSON(content.document),'round trip')
    }
    const bad={kind:'rich',document:{...adr,blocks:[{type:'untrusted',id:'x'}]}}
    let caught=false
    try{a.load(bad)}catch{caught=true}
    check(caught&&a.snapshot().document.blocks[0].id==='b1','fail closed')
    let count=0
    const off=a.subscribe(()=>count++)
    check(a.capabilities.includes('append')&&!a.command('unknown'),'capability')
    a.setReadOnly(true)
    check(!a.command('append','foo')&&!count,'readonly')
    a.setReadOnly(false)
    check(a.command('append','end')&&count===1,'changed')
    off()
    check(a.snapshot().document.blocks.at(-1).content[0].text==='end','snapshot')
    a.destroy();a.destroy()
    check(!root.firstChild&&count===1,'destroy')
  }
  const a=createAdapter(root)
  const full=structuredClone(r1.content.document.blocks[2])
  full.rows[0].cells[0].blocks[0].content[0].text='a'.repeat(500000)
  const atLimit={kind:'rich',document:{format:'bm.document',schemaVersion:1,blocks:[full]}}
  a.load(atLimit)
  check(!a.command('belowTable')&&!a.command('aboveTable'),'projection length')
  check(canonicalJSON(a.snapshot().document)===canonicalJSON(atLimit.document),'unchanged at limit')
  const doc=structuredClone(adr)
  doc.blocks[2].rows[1].cells.reverse()
  const cells=doc.blocks[2].rows[1].cells
  cells[0].blocks[0].content=[{type:'text',text:'right'}]
  cells[1].blocks[0].content=[{type:'text',text:'left'}]
  check(plain(doc.blocks).includes('left\tright'),'AI coordinates')
  a.load({kind:'rich',document:doc})
  for(const target of [root,render(doc.blocks)])check(target.querySelector('td').textContent==='left','coordinate')
  check(canonicalJSON(a.snapshot().document)===canonicalJSON(doc),'original order')
  a.load({kind:'rich',document:{...adr,blocks:[{...adr.blocks[1],id:'a',align:'end'},{...adr.blocks[1],align:'start'}]}})
  const range=document.createRange()
  range.selectNodeContents(root.firstChild)
  const selection=window.getSelection()
  a.focus()
  selection.removeAllRanges()
  selection.addRange(range)
  window.adapter=a
}

import notes from '../model/notes.json'
export function noteContract(){
  const root=document.body.appendChild(document.createElement('div'))
  const a=createAdapter(root)
  a.load(notes.content)
  const scope=a.proposalScope()
  check(scope.text===plain(notes.content.document.blocks),'note context')
  let rejected=false
  try{scope.resolve(0,6,'replacement')}catch{rejected=true}
  check(rejected,'reference boundary')
  check(a.snapshot().document.schemaVersion===2,'v2 snapshot')
  a.destroy()
}
